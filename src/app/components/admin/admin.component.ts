import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataTableComponent, TableColumn, TableAction } from '../shared/data-table/data-table.component';
import { PolimarketService } from '../../services/polimarket.service';
import Swal from 'sweetalert2';

/**
 * Componente de Administración RRHH
 * Gestiona autorizaciones de vendedores para acceder a sistemas
 */
@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent],
  templateUrl: './admin.component.html',
  styleUrl: './admin.component.css'
})
export class AdminComponent implements OnInit {
  // ========== DATOS ==========
  autorizaciones: any[] = [];
  vendedoresAutorizados: any[] = [];
  vendedores: any[] = [];
  loading = false;
  sellerId: number = 1;

  // ========== MODALES ==========
  mostrarModalAutorizacion = false;
  mostrarModalRevocarAuth = false;
  vendedorSeleccionado: any = null;
  autorizacionesSeleccionadas: Set<number> = new Set();
  autorizacionesDelVendedor: any[] = [];
  formAutorizacion: any = {
    sellerId: '',
    system: '',
    descripcion: ''
  };

  // ========== SISTEMAS DISPONIBLES ==========
  sistemasDisponibles = [
    { value: 'VENTAS', label: 'Módulo de Ventas' },
    { value: 'INVENTARIO', label: 'Gestión de Inventario' },
    { value: 'PROVEEDORES', label: 'Módulo de Proveedores' },
    { value: 'ENTREGAS', label: 'Módulo de Entregas' },
    { value: 'RRHH', label: 'Administración RRHH' }
  ];

  // ========== CONFIGURACIÓN DataTable ==========
  tableColumns: TableColumn[] = [
    {
      key: 'name',
      label: 'Vendedor',
      width: '180px',
      sortable: true,
      searchable: true,
      formatter: (value) => value || '-'
    },
    {
      key: 'systems',
      label: 'Sistemas Autorizados',
      width: '280px',
      sortable: true,
      searchable: true,
      formatter: (value: string) => value ? value.split(', ').map(s => s.trim()).join(' • ') : 'Sin autorizar'
    },
    {
      key: 'authCount',
      label: 'Total de Autorizaciones',
      width: '140px',
      sortable: true,
      template: 'badge',
      badgeColor: () => 'badge-primary',
      formatter: (value) => value.toString()
    }
  ];

  tableActions: TableAction[] = [
    {
      type: 'revoke',
      icon: 'fa-ban',
      label: 'Revocar',
      color: 'btn-outline-danger',
      confirmation: true
    }
  ];

  constructor(private api: PolimarketService) {}

  ngOnInit() {
    this.cargarVendedores();
  }

  /**
   * Carga la lista de vendedores disponibles y luego las autorizaciones
   */
  cargarVendedores() {
    this.api.getVendedores().subscribe({
      next: (data: any) => {
        this.vendedores = Array.isArray(data) ? data : (data?.data || []);
        // Cargar autorizaciones DESPUÉS de que los vendedores estén listos
        this.cargarAutorizaciones();
      },
      error: (error) => {
        console.error('Error cargando vendedores:', error);
        this.vendedores = [];
        // Cargar autorizaciones de todas formas
        this.cargarAutorizaciones();
      }
    });
  }

  /**
   * Carga todas las autorizaciones del sistema (solo activas)
   */
  cargarAutorizaciones() {
    this.loading = true;
    this.api.obtenerTodasAutorizaciones().subscribe({
      next: (data) => {
        // Filtrar solo autorizaciones activas (no revocadas)
        const autorizacionesActivas = data.filter((auth: any) => auth.status !== 'REVOKED');
        this.autorizaciones = autorizacionesActivas;
        this.procesarVendedoresAutorizados(autorizacionesActivas);
        this.loading = false;
      },
      error: (error) => {
        console.error('Error:', error);
        this.autorizaciones = [];
        this.vendedoresAutorizados = [];
        this.loading = false;
      }
    });
  }

  /**
   * Procesa las autorizaciones para extraer vendedores únicos
   */
  private procesarVendedoresAutorizados(autorizaciones: any[]) {
    const vendedoresUnicosMap = new Map();

    autorizaciones.forEach((auth: any) => {
      if (!vendedoresUnicosMap.has(auth.sellerId)) {
        // Encontrar el nombre del vendedor buscando en el array
        let nombre = `Vendedor #${auth.sellerId}`;

        const vendedor = this.vendedores.find((v: any) => v.id === auth.sellerId);
        if (vendedor) {
          // Intentar diferentes campos de nombre
          nombre = vendedor.name
            || vendedor.firstName
            || vendedor.first_name
            || `${vendedor.firstName || ''} ${vendedor.lastName || ''}`.trim()
            || `${vendedor.first_name || ''} ${vendedor.last_name || ''}`.trim()
            || nombre;
        }

        vendedoresUnicosMap.set(auth.sellerId, {
          id: auth.sellerId,
          name: nombre,
          authCount: 0,
          systems: new Set()
        });
      }

      const vendedorData = vendedoresUnicosMap.get(auth.sellerId);
      vendedorData.authCount++;
      vendedorData.systems.add(auth.targetSystem);
    });

    this.vendedoresAutorizados = Array.from(vendedoresUnicosMap.values()).map((v: any) => ({
      ...v,
      systems: Array.from(v.systems).join(', ')
    }));
  }

  /**
   * Recarga todas las autorizaciones
   */
  recargarAutorizaciones() {
    this.cargarAutorizaciones();
  }

  /**
   * Abre modal para crear una nueva autorización
   */
  abrirFormularioNuevaAutorizacion() {
    this.formAutorizacion = {
      sellerId: '',
      system: '',
      descripcion: ''
    };
    this.mostrarModalAutorizacion = true;
  }

  /**
   * Cierra modal de crear autorización
   */
  cerrarModalAutorizacion() {
    this.mostrarModalAutorizacion = false;
    this.formAutorizacion = {
      sellerId: '',
      system: '',
      descripcion: ''
    };
  }

  /**
   * Valida y guarda la nueva autorización
   */
  guardarAutorizacion() {
    // Validaciones
    if (!this.formAutorizacion.sellerId) {
      Swal.fire('Error', 'Debes seleccionar un vendedor', 'error');
      return;
    }

    if (!this.formAutorizacion.system) {
      Swal.fire('Error', 'Debes seleccionar un sistema', 'error');
      return;
    }

    // Preparar payload
    const autorizacion = {
      sellerId: parseInt(this.formAutorizacion.sellerId),
      system: this.formAutorizacion.system,
      employeeId: 1 // Por defecto, usar employeeId = 1 como indica el contexto
    };

    // Llamar API para crear autorización
    this.crearAutorizacion(autorizacion);
  }

  /**
   * Crea una nueva autorización llamando a la API
   */
  private crearAutorizacion(autorizacion: any) {
    this.api.crearAutorizacion(autorizacion).subscribe({
      next: (result: any) => {
        Swal.fire(
          'Éxito',
          `Autorización creada para vendedor #${autorizacion.sellerId} en sistema ${autorizacion.system}`,
          'success'
        );
        this.cerrarModalAutorizacion();
        this.cargarAutorizaciones();
      },
      error: (error: any) => {
        console.error('Error creando autorización:', error);
        Swal.fire(
          'Error',
          error.error?.message || 'Error al crear autorización',
          'error'
        );
      }
    });
  }

  /**
   * Obtiene la etiqueta (label) de un sistema
   */
  getSystemLabel(systemValue: string): string {
    const sistema = this.sistemasDisponibles.find(s => s.value === systemValue);
    return sistema?.label || systemValue;
  }

  /**
   * Mapea el estado de la autorización a texto legible
   */
  getStatusText(status: string): string {
    const statusMap: { [key: string]: string } = {
      'ACTIVE': 'Activo',
      'INACTIVE': 'Inactivo',
      'PENDING': 'Pendiente',
      'REVOKED': 'Revocado'
    };
    return statusMap[status] || status;
  }

  /**
   * Retorna la clase CSS del badge según el estado
   */
  getStatusBadgeColor(status: string): string {
    const colorMap: { [key: string]: string } = {
      'ACTIVE': 'badge-success',
      'INACTIVE': 'badge-warning',
      'PENDING': 'badge-info',
      'REVOKED': 'badge-danger'
    };
    return colorMap[status] || 'badge-secondary';
  }

  /**
   * Maneja las acciones del tabla (revocar)
   */
  onTableAction(event: { action: TableAction; row: any; rowIndex: number }) {
    const { action, row } = event;

    if (action.type === 'revoke') {
      this.mostrarModalRevocar(row);
    }
  }

  /**
   * Abre modal para seleccionar qué autorizaciones revocar
   */
  private mostrarModalRevocar(vendedor: any) {
    // Obtener todas las autorizaciones de este vendedor
    const autorizacionesVendedor = this.autorizaciones.filter(
      (auth: any) => auth.sellerId === vendedor.id
    );

    if (autorizacionesVendedor.length === 0) {
      Swal.fire({
        title: 'Sin autorizaciones',
        text: 'Este vendedor no tiene autorizaciones',
        icon: 'info',
        confirmButtonText: 'Aceptar'
      });
      return;
    }

    // Guardar vendedor y autorizaciones en el componente
    this.vendedorSeleccionado = vendedor;
    this.autorizacionesDelVendedor = autorizacionesVendedor;
    this.autorizacionesSeleccionadas.clear();

    // Marcar la primera por defecto
    if (autorizacionesVendedor.length > 0) {
      this.autorizacionesSeleccionadas.add(autorizacionesVendedor[0].id);
    }

    // Mostrar el modal
    this.mostrarModalRevocarAuth = true;
  }

  /**
   * Cierra modal de revocar autorizaciones
   */
  cerrarModalRevocar() {
    this.mostrarModalRevocarAuth = false;
    this.vendedorSeleccionado = null;
    this.autorizacionesDelVendedor = [];
    this.autorizacionesSeleccionadas.clear();
  }

  /**
   * Alterna selección de una autorización
   */
  toggleAutorizacion(authId: number) {
    if (this.autorizacionesSeleccionadas.has(authId)) {
      this.autorizacionesSeleccionadas.delete(authId);
    } else {
      this.autorizacionesSeleccionadas.add(authId);
    }
  }

  /**
   * Revoca las autorizaciones seleccionadas
   */
  revocarSeleccionadas() {
    if (this.autorizacionesSeleccionadas.size === 0) {
      Swal.fire('Error', 'Selecciona al menos una autorización', 'error');
      return;
    }

    const authIds = Array.from(this.autorizacionesSeleccionadas);
    this.revocarMultiples(authIds);
    this.cerrarModalRevocar();
  }

  /**
   * Revoca múltiples autorizaciones
   */
  private revocarMultiples(authIds: number[]) {
    let completadas = 0;
    let errores = 0;
    let mensajesError: string[] = [];

    // Mostrar cargando
    Swal.fire({
      title: 'Revocando...',
      html: `Procesando ${authIds.length} autorización(es)`,
      allowOutsideClick: false,
      allowEscapeKey: false,
      didOpen: () => {
        Swal.showLoading();
      }
    });

    // Revocar cada una
    authIds.forEach((authId: number) => {
      this.api.revocarAutorizacion(authId).subscribe({
        next: () => {
          completadas++;
          if (completadas + errores === authIds.length) {
            this.finalizarRevocacion(completadas, errores, mensajesError);
          }
        },
        error: (error) => {
          errores++;
          const mensaje = error?.error?.message || error?.message || 'Error desconocido';
          mensajesError.push(mensaje);
          console.error('Error revocando autorización #' + authId + ':', error);
          if (completadas + errores === authIds.length) {
            this.finalizarRevocacion(completadas, errores, mensajesError);
          }
        }
      });
    });
  }

  /**
   * Finaliza el proceso de revocación
   */
  private finalizarRevocacion(completadas: number, errores: number, mensajesError: string[] = []) {
    if (errores === 0) {
      Swal.fire({
        title: 'Éxito',
        text: `Se revocaron ${completadas} autorización(es) exitosamente`,
        icon: 'success',
        confirmButtonText: 'Aceptar'
      });
    } else if (completadas === 0) {
      // Todos los intentos fallaron
      let htmlContent = `<div style="text-align: left;">
        <p><strong>No se pudo completar la revocación</strong></p>`;

      if (mensajesError.length > 0) {
        htmlContent += '<p style="font-size: 0.9rem; color: #e11d48;"><strong>Errores:</strong></p><ul style="text-align: left;">';
        mensajesError.forEach(msg => {
          htmlContent += `<li style="margin-bottom: 0.5rem;">${msg}</li>`;
        });
        htmlContent += '</ul>';
      }

      htmlContent += '</div>';

      Swal.fire({
        title: 'Error',
        html: htmlContent,
        icon: 'error',
        confirmButtonText: 'Aceptar'
      });
    } else {
      // Algunos se completaron, otros fallaron
      let htmlContent = `<div style="text-align: left;">
        <p>✅ <strong>${completadas}</strong> revocada(s) exitosamente</p>
        <p>❌ <strong>${errores}</strong> error(es)</p>`;

      if (mensajesError.length > 0) {
        htmlContent += '<p style="font-size: 0.9rem; color: #e11d48; margin-top: 1rem;"><strong>Errores:</strong></p><ul style="text-align: left; margin: 0.5rem 0;">';
        mensajesError.forEach(msg => {
          htmlContent += `<li style="margin-bottom: 0.5rem; font-size: 0.85rem;">${msg}</li>`;
        });
        htmlContent += '</ul>';
      }

      htmlContent += '</div>';

      Swal.fire({
        title: 'Parcial',
        html: htmlContent,
        icon: 'warning',
        confirmButtonText: 'Aceptar'
      });
    }

    // Recargar datos
    this.cargarAutorizaciones();
  }

}
