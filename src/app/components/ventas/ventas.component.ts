import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataTableComponent, TableColumn, TableAction } from '../shared/data-table/data-table.component';
import { PolimarketService } from '../../services/polimarket.service';
import Swal from 'sweetalert2';

/**
 * Componente del módulo de Ventas
 * Gestiona clientes, consultas de disponibilidad y registro de ventas
 */
@Component({
  selector: 'app-ventas',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent],
  templateUrl: './ventas.component.html',
  styleUrl: './ventas.component.css'
})
export class VentasComponent implements OnInit {
  // ========== DATOS ==========
  clientes: any[] = [];
  ventas: any[] = [];
  vendedores: any[] = [];
  productos: any[] = [];
  loading = false;
  sellerId = 1;
  productId = 1;
  quantity = 1;
  activeTab: string = 'clientes';

  // ========== MODAL CLIENTES ==========
  modalCliente = {
    isOpen: false,
    isEditing: false,
    id: null,
    name: '',
    phone: '',
    address: '',
    identification: ''
  };
  clienteFormSubmitted = false;

  // ========== CONFIGURACIÓN TABLA CLIENTES ==========
  clientesColumns: TableColumn[] = [
    {
      key: 'id',
      label: 'ID',
      width: '60px',
      sortable: true,
      formatter: (value) => `#${value}`
    },
    {
      key: 'name',
      label: 'Nombre',
      sortable: true,
      searchable: true
    },
    {
      key: 'identification',
      label: 'Identificación',
      width: '130px',
      sortable: true
    },
    {
      key: 'phone',
      label: 'Teléfono',
      width: '140px',
      sortable: true
    },
    {
      key: 'address',
      label: 'Dirección',
      sortable: true,
      searchable: true
    }
  ];

  clientesActions: TableAction[] = [
    {
      type: 'view',
      icon: 'fa-eye',
      label: 'Ver cliente',
      color: 'btn-outline-primary'
    },
    {
      type: 'edit',
      icon: 'fa-edit',
      label: 'Editar',
      color: 'btn-outline-info'
    },
    {
      type: 'delete',
      icon: 'fa-trash',
      label: 'Eliminar',
      color: 'btn-outline-danger'
    }
  ];

  // ========== CONFIGURACIÓN TABLA VENTAS ==========
  ventasColumns: TableColumn[] = [
    {
      key: 'id',
      label: 'ID Venta',
      width: '80px',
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
      key: 'details',
      label: 'Ítems',
      width: '100px',
      sortable: false,
      formatter: (value) => `${value?.length || 0} item(s)`
    },
    {
      key: 'monto',
      label: 'Monto Total',
      width: '130px',
      sortable: true,
      template: 'currency'
    }
  ];

  ventasActions: TableAction[] = [
    {
      type: 'view',
      icon: 'fa-eye',
      label: 'Ver detalles',
      color: 'btn-outline-primary'
    }
  ];

  constructor(private api: PolimarketService) {}

  ngOnInit() {
    this.cargarClientes();
    this.cargarVentas();
    this.cargarVendedores();
    this.cargarProductos();
  }

  /**
   * Carga la lista de vendedores
   */
  cargarVendedores() {
    this.api.getVendedores().subscribe({
      next: (data) => {
        this.vendedores = data;
      },
      error: (error) => {
        console.error('Error cargando vendedores:', error);
      }
    });
  }

  /**
   * Carga la lista de productos
   */
  cargarProductos() {
    this.api.getProductos().subscribe({
      next: (data) => {
        this.productos = data;
      },
      error: (error) => {
        console.error('Error cargando productos:', error);
      }
    });
  }

  /**
   * Carga la lista de clientes
   */
  cargarClientes() {
    this.loading = true;
    this.api.getClientes().subscribe({
      next: (data) => {
        this.clientes = data;
        this.loading = false;
      },
      error: (error) => {
        console.error('Error cargando clientes:', error);
        this.loading = false;
      }
    });
  }

  /**
   * Carga las ventas del vendedor
   */
  cargarVentas() {
    this.loading = true;
    this.api.getVentasPorVendedor(this.sellerId).subscribe({
      next: (data) => {
        // Agregar monto calculado a cada venta
        this.ventas = data.map(venta => ({
          ...venta,
          monto: this.calcularMontoVenta(venta)
        }));
        this.loading = false;
      },
      error: (error) => {
        console.error('Error cargando ventas:', error);
        this.loading = false;
      }
    });
  }

  /**
   * Verifica la disponibilidad de un producto
   */
  verificarDisponibilidad() {
    this.api.getDisponibilidad(this.productId).subscribe({
      next: (data) => {
        Swal.fire({
          title: 'Stock Disponible',
          text: JSON.stringify(data[0]),
          icon: 'success',
          confirmButtonText: 'Aceptar'
        });
      },
      error: (error) => {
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
   * Calcula el monto total de una venta
   */
  private calcularMontoVenta(venta: any): number {
    if (!venta.details) return 0;
    return venta.details.reduce((sum: number, d: any) => sum + (d.quantity * d.unitPrice), 0);
  }

  /**
   * Maneja las acciones de la tabla de clientes
   */
  onClientesAction(event: { action: TableAction; row: any; rowIndex: number }) {
    const { action, row } = event;
    if (action.type === 'view') {
      this.verClienteDetalles(row);
    } else if (action.type === 'edit') {
      this.abrirModalEditarCliente(row);
    } else if (action.type === 'delete') {
      this.confirmarEliminacionCliente(row);
    }
  }

  /**
   * Maneja las acciones de la tabla de ventas
   */
  onVentasAction(event: { action: TableAction; row: any; rowIndex: number }) {
    const { action, row } = event;
    if (action.type === 'view') {
      this.verVentaDetalles(row);
    }
  }

  /**
   * Muestra los detalles de un cliente
   */
  private verClienteDetalles(cliente: any) {
    Swal.fire({
      title: 'Detalles del Cliente',
      html: `
        <div style="text-align: left;">
          <p><strong>Nombre:</strong> ${cliente.name}</p>
          <p><strong>Teléfono:</strong> ${cliente.phone}</p>
          <p><strong>Dirección:</strong> ${cliente.address}</p>
        </div>
      `,
      icon: 'info',
      confirmButtonText: 'Cerrar'
    });
  }

  /**
   * Muestra los detalles de una venta
   */
  private verVentaDetalles(venta: any) {
    const detalles = venta.details?.map((d: any) =>
      `<li>${d.quantity}x Producto ${d.productId} @ $${d.unitPrice}</li>`
    ).join('') || '<li>Sin items</li>';

    Swal.fire({
      title: `Venta #${venta.id}`,
      html: `
        <div style="text-align: left;">
          <p><strong>Fecha:</strong> ${new Date(venta.date).toLocaleDateString('es-CO')}</p>
          <p><strong>Monto Total:</strong> $${venta.monto}</p>
          <p><strong>Ítems:</strong></p>
          <ul>${detalles}</ul>
        </div>
      `,
      icon: 'info',
      confirmButtonText: 'Cerrar'
    });
  }

  /**
   * Abre modal para registrar nueva venta
   */
  abrirModalNuevaVenta() {
    // Generar opciones de vendedores
    const vendedoresOpciones = this.vendedores
      .map(v => `<option value="${v.id}">${v.name || `Vendedor #${v.id}`}</option>`)
      .join('');

    // Generar opciones de productos
    const productosOpciones = this.productos
      .map(p => `<option value="${p.id}">${p.name || `Producto #${p.id}`}</option>`)
      .join('');

    Swal.fire({
      title: 'Registrar Nueva Venta',
      html: `
        <div style="text-align: left; margin-top: 1rem;">
          <div class="mb-3">
            <label style="display: block; margin-bottom: 0.5rem; font-weight: 600; color: #cbd5e1;">Vendedor</label>
            <select id="vendedorId" class="form-control" style="background-color: #0f172a; color: #e2e8f0; border: 1px solid #334155; padding: 0.5rem;">
              <option value="">Selecciona un vendedor</option>
              ${vendedoresOpciones}
            </select>
          </div>
          <div class="mb-3">
            <label style="display: block; margin-bottom: 0.5rem; font-weight: 600; color: #cbd5e1;">Producto</label>
            <select id="productoId" class="form-control" style="background-color: #0f172a; color: #e2e8f0; border: 1px solid #334155; padding: 0.5rem;">
              <option value="">Selecciona un producto</option>
              ${productosOpciones}
            </select>
          </div>
          <div class="mb-3">
            <label style="display: block; margin-bottom: 0.5rem; font-weight: 600; color: #cbd5e1;">Cantidad</label>
            <input id="cantidad" type="number" class="form-control" placeholder="Ej: 1" min="1" value="${this.quantity}" style="background-color: #0f172a; color: #e2e8f0; border: 1px solid #334155; padding: 0.5rem;">
          </div>
        </div>
      `,
      icon: 'info',
      showCancelButton: true,
      confirmButtonText: 'Registrar Venta',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#198754',
      cancelButtonColor: '#6c757d'
    }).then((result) => {
      if (result.isConfirmed) {
        const vendedorId = parseInt((document.getElementById('vendedorId') as HTMLSelectElement)?.value || '0');
        const productoId = parseInt((document.getElementById('productoId') as HTMLSelectElement)?.value || '0');
        const cantidad = parseInt((document.getElementById('cantidad') as HTMLInputElement)?.value || '0');

        if (vendedorId > 0 && productoId > 0 && cantidad > 0) {
          this.registrarNuevaVenta(vendedorId, productoId, cantidad);
        } else {
          Swal.fire('Error', 'Por favor completa todos los campos con valores válidos', 'error');
        }
      }
    });
  }

  /**
   * Registra una nueva venta
   */
  private registrarNuevaVenta(vendedorId: number, productoId: number, cantidad: number) {
    const saleData = {
      sellerId: vendedorId,
      clientId: 1, // Por defecto cliente 1 (puedes modificar)
      details: [
        {
          productId: productoId,
          quantity: cantidad,
          unitPrice: 0 // Se calcula en backend
        }
      ]
    };

    this.api.crearVenta(saleData).subscribe({
      next: (result: any) => {
        Swal.fire('Éxito', 'Venta registrada correctamente', 'success');
        this.cargarVentas();
      },
      error: (error: any) => {
        Swal.fire('Error', error.error?.message || 'Error al registrar venta', 'error');
      }
    });
  }

  /**
   * Abre modal para crear nuevo cliente
   */
  abrirModalNuevoCliente() {
    this.modalCliente = {
      isOpen: true,
      isEditing: false,
      id: null,
      name: '',
      phone: '',
      address: '',
      identification: ''
    };
  }

  /**
   * Abre modal para editar cliente existente
   */
  abrirModalEditarCliente(cliente: any) {
    this.modalCliente = {
      isOpen: true,
      isEditing: true,
      id: cliente.id,
      name: cliente.name,
      phone: cliente.phone,
      address: cliente.address,
      identification: cliente.identification
    };
  }

  /**
   * Cierra el modal de clientes
   */
  cerrarModalCliente() {
    this.modalCliente = {
      isOpen: false,
      isEditing: false,
      id: null,
      name: '',
      phone: '',
      address: '',
      identification: ''
    };
    this.clienteFormSubmitted = false;
  }

  /**
   * Guarda un nuevo cliente o actualiza uno existente
   */
  guardarCliente() {
    this.clienteFormSubmitted = true;

    if (!this.modalCliente.name || !this.modalCliente.phone || !this.modalCliente.address || !this.modalCliente.identification) {
      return;
    }

    if (this.modalCliente.isEditing && this.modalCliente.id) {
      this.guardarEdicionCliente(this.modalCliente.id as number);
    } else {
      this.guardarNuevoCliente();
    }
  }

  /**
   * Guarda un nuevo cliente
   */
  private guardarNuevoCliente() {
    const clientData = {
      name: this.modalCliente.name,
      phone: this.modalCliente.phone,
      address: this.modalCliente.address,
      identification: this.modalCliente.identification
    };

    this.api.crearCliente(clientData).subscribe({
      next: (result: any) => {
        Swal.fire('Éxito', 'Cliente creado correctamente', 'success');
        this.cerrarModalCliente();
        this.cargarClientes();
      },
      error: (error: any) => {
        Swal.fire('Error', error.error?.message || 'Error al crear cliente', 'error');
      }
    });
  }

  /**
   * Guarda cambios de un cliente existente
   */
  private guardarEdicionCliente(clienteId: number) {
    const clientData = {
      name: this.modalCliente.name,
      phone: this.modalCliente.phone,
      address: this.modalCliente.address,
      identification: this.modalCliente.identification
    };

    this.api.actualizarCliente(clienteId, clientData).subscribe({
      next: (result: any) => {
        Swal.fire('Éxito', 'Cliente actualizado correctamente', 'success');
        this.cerrarModalCliente();
        this.cargarClientes();
      },
      error: (error: any) => {
        Swal.fire('Error', error.error?.message || 'Error al actualizar cliente', 'error');
      }
    });
  }

  /**
   * Confirma la eliminación de un cliente
   */
  confirmarEliminacionCliente(cliente: any) {
    Swal.fire({
      title: '¿Eliminar cliente?',
      text: `¿Estás seguro de que deseas eliminar a "${cliente.name}"?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6c757d'
    }).then((result) => {
      if (result.isConfirmed) {
        this.eliminarCliente(cliente.id);
      }
    });
  }

  /**
   * Elimina un cliente del sistema
   */
  private eliminarCliente(clienteId: number) {
    this.api.eliminarCliente(clienteId).subscribe({
      next: (result: any) => {
        Swal.fire('Éxito', 'Cliente eliminado correctamente', 'success');
        this.cargarClientes();
      },
      error: (error: any) => {
        Swal.fire('Error', error.error?.message || 'Error al eliminar cliente', 'error');
      }
    });
  }
}
