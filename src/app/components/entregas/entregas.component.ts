import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataTableComponent, TableColumn, TableAction } from '../shared/data-table/data-table.component';
import { PolimarketService } from '../../services/polimarket.service';
import Swal from 'sweetalert2';

/**
 * Componente de Entregas
 * Gestiona el despacho y confirmación de entregas
 */
@Component({
  selector: 'app-entregas',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent],
  templateUrl: './entregas.component.html',
  styleUrl: './entregas.component.css'
})
export class EntregasComponent implements OnInit {
  // ========== DATOS ==========
  entregas: any[] = [];
  ventas: any[] = [];
  loading = false;

  // ========== MODALES ==========
  mostrarModalCrearEntrega = false;
  formEntrega: any = {
    saleId: '',
    destinationAddress: ''
  };

  // ========== CONFIGURACIÓN DataTable ==========
  tableColumns: TableColumn[] = [
    {
      key: 'id',
      label: 'ID',
      width: '60px',
      sortable: true,
      formatter: (value) => `#${value}`
    },
    {
      key: 'date',
      label: 'Fecha',
      width: '120px',
      sortable: true,
      template: 'date'
    },
    {
      key: 'clientId',
      label: 'Cliente ID',
      width: '120px',
      sortable: true,
      formatter: (value) => `Cliente #${value}`
    },
    {
      key: 'address',
      label: 'Dirección',
      sortable: true,
      searchable: true
    },
    {
      key: 'status',
      label: 'Estado',
      width: '130px',
      sortable: true,
      template: 'badge',
      formatter: (value) => this.getStatusText(value),
      badgeColor: (value) => this.getStatusBadgeColor(value)
    }
  ];

  tableActions: TableAction[] = [
    {
      type: 'view',
      icon: 'fa-eye',
      label: 'Ver detalles',
      color: 'btn-outline-primary'
    },
    {
      type: 'dispatch',
      icon: 'fa-truck',
      label: 'Despachar',
      color: 'btn-outline-warning'
    },
    {
      type: 'confirm',
      icon: 'fa-check',
      label: 'Confirmar',
      color: 'btn-outline-success',
      confirmation: true
    }
  ];

  constructor(private api: PolimarketService) {}

  ngOnInit() {
    this.cargarEntregas();
    this.cargarVentas();
  }

  /**
   * Carga la lista de ventas disponibles
   */
  cargarVentas() {
    this.api.getVentasPorVendedor(1).subscribe({
      next: (data) => {
        this.ventas = data;
      },
      error: (error) => {
        console.error('Error cargando ventas:', error);
        // Si falla, intentamos obtener clientes como alternativa
        this.api.getClientes().subscribe({
          next: (clientes) => {
            this.ventas = clientes;
          },
          error: (err) => {
            console.error('Error cargando clientes:', err);
          }
        });
      }
    });
  }

  /**
   * Carga las entregas pendientes
   */
  cargarEntregas() {
    this.loading = true;
    this.api.getEntregasPendientes().subscribe({
      next: (data) => {
        this.entregas = data;
        this.loading = false;
      },
      error: (error) => {
        console.error('Error:', error);
        this.loading = false;
      }
    });
  }

  /**
   * Mapea el estado de entrega a texto legible
   */
  getStatusText(status: string): string {
    const statusMap: { [key: string]: string } = {
      'PENDING': 'Pendiente',
      'DISPATCHED': 'Despachada',
      'IN_TRANSIT': 'En Tránsito',
      'DELIVERED': 'Entregada',
      'FAILED': 'Fallida'
    };
    return statusMap[status] || status;
  }

  /**
   * Retorna la clase CSS del badge según el estado
   */
  getStatusBadgeColor(status: string): string {
    const colorMap: { [key: string]: string } = {
      'PENDING': 'badge-warning',
      'DISPATCHED': 'badge-info',
      'IN_TRANSIT': 'badge-primary',
      'DELIVERED': 'badge-success',
      'FAILED': 'badge-danger'
    };
    return colorMap[status] || 'badge-secondary';
  }

  /**
   * Maneja las acciones del tabla
   */
  onTableAction(event: { action: TableAction; row: any; rowIndex: number }) {
    const { action, row } = event;

    if (action.type === 'view') {
      this.verDetalles(row);
    } else if (action.type === 'dispatch') {
      this.despacharEntrega(row.id);
    } else if (action.type === 'confirm') {
      this.confirmarEntrega(row.id);
    }
  }

  /**
   * Muestra los detalles de una entrega
   */
  private verDetalles(entrega: any) {
    Swal.fire({
      title: 'Detalles de Entrega',
      html: `
        <div style="text-align: left;">
          <p><strong>ID:</strong> #${entrega.id}</p>
          <p><strong>Cliente:</strong> #${entrega.clientId}</p>
          <p><strong>Dirección:</strong> ${entrega.address}</p>
          <p><strong>Fecha:</strong> ${new Date(entrega.date).toLocaleDateString('es-CO')}</p>
          <p><strong>Estado:</strong> ${this.getStatusText(entrega.status)}</p>
        </div>
      `,
      icon: 'info',
      confirmButtonText: 'Cerrar'
    });
  }

  /**
   * Confirma una entrega como completada
   */
  private confirmarEntrega(deliveryId: number) {
    this.api.confirmarEntrega(deliveryId).subscribe({
      next: () => {
        Swal.fire({
          title: 'Éxito',
          text: 'Entrega confirmada exitosamente',
          icon: 'success',
          confirmButtonText: 'Aceptar'
        });
        this.cargarEntregas();
      },
      error: (error) => {
        console.error('Error:', error);
        Swal.fire({
          title: 'Error',
          text: error.message,
          icon: 'error',
          confirmButtonText: 'Aceptar'
        });
      }
    });
  }

  /**
   * Despacha una entrega
   */
  private despacharEntrega(deliveryId: number) {
    this.api.despacharEntrega(deliveryId).subscribe({
      next: () => {
        Swal.fire({
          title: 'Éxito',
          text: 'Entrega despachada exitosamente',
          icon: 'success',
          confirmButtonText: 'Aceptar'
        });
        this.cargarEntregas();
      },
      error: (error) => {
        console.error('Error:', error);
        Swal.fire({
          title: 'Error',
          text: error.message,
          icon: 'error',
          confirmButtonText: 'Aceptar'
        });
      }
    });
  }

  /**
   * Abre modal para crear una nueva entrega
   */
  abrirModalCrearEntrega() {
    if (this.ventas.length === 0) {
      Swal.fire({
        title: 'Advertencia',
        text: 'No hay ventas disponibles. Por favor, crea una venta primero.',
        icon: 'warning',
        confirmButtonText: 'Aceptar'
      });
      return;
    }
    this.formEntrega = {
      saleId: '',
      destinationAddress: ''
    };
    this.mostrarModalCrearEntrega = true;
  }

  /**
   * Cierra modal de crear entrega
   */
  cerrarModalCrearEntrega() {
    this.mostrarModalCrearEntrega = false;
    this.formEntrega = {
      saleId: '',
      destinationAddress: ''
    };
  }

  /**
   * Valida y guarda una nueva entrega
   */
  guardarEntrega() {
    if (!this.formEntrega.saleId) {
      Swal.fire('Error', 'Debes seleccionar una venta', 'error');
      return;
    }
    if (!this.formEntrega.destinationAddress?.trim()) {
      Swal.fire('Error', 'La dirección de entrega es obligatoria', 'error');
      return;
    }

    const entrega = {
      saleId: parseInt(this.formEntrega.saleId),
      destinationAddress: this.formEntrega.destinationAddress.trim(),
      items: [] // items vacío por simplicidad, se pueden agregar desde la venta automáticamente
    };

    this.api.crearEntrega(entrega).subscribe({
      next: () => {
        Swal.fire('Éxito', 'Entrega creada correctamente', 'success');
        this.cerrarModalCrearEntrega();
        this.cargarEntregas();
      },
      error: (error: any) => {
        Swal.fire('Error', error.error?.message || 'Error al crear entrega', 'error');
      }
    });
  }
}
