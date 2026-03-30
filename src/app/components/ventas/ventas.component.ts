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

  // ========== MODAL BÚSQUEDA VENDEDOR ==========
  mostrarModalBuscador = false;
  sellerIdBuscador = 1;

  // ========== MODAL NUEVA VENTA ==========
  mostrarModalVenta = false;
  buscadorCliente = '';
  modalVenta = {
    clienteId: '',
    vendedorId: '',
    productoId: '',
    cantidad: 1,
    precio: 0
  };

  // ========== MODAL DETALLES VENTA ==========
  mostrarModalDetalles = false;
  ventaSeleccionada: any = null;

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
  /**
   * Abre modal con detalles de venta
   */
  private verVentaDetalles(venta: any) {
    this.ventaSeleccionada = venta;
    this.mostrarModalDetalles = true;
  }

  /**
   * Cierra modal de detalles de venta
   */
  cerrarModalDetalles() {
    this.mostrarModalDetalles = false;
    this.ventaSeleccionada = null;
  }

  /**
   * Obtiene el nombre del vendedor por su ID
   */
  getVendedorNombre(vendedorId: number): string {
    const vendedor = this.vendedores.find((v: any) => v.id === vendedorId);
    return vendedor ? vendedor.name : `Vendedor #${vendedorId}`;
  }

  /**
   * Obtiene el nombre del cliente por su ID
   */
  getClienteNombre(clienteId: number): string {
    const cliente = this.clientes.find((c: any) => c.id === clienteId);
    return cliente ? cliente.name : `Cliente #${clienteId}`;
  }

  /**
   * Traduce el estado de la venta al español
   */
  getStatusText(status: string): string {
    const statusMap: { [key: string]: string } = {
      'CONFIRMED': 'Confirmado',
      'PENDING': 'Pendiente',
      'COMPLETED': 'Completado',
      'CANCELLED': 'Cancelado'
    };
    return statusMap[status] || status;
  }

  /**
   * Abre modal para registrar nueva venta
   */
  abrirModalNuevaVenta() {
    this.modalVenta = {
      clienteId: '',
      vendedorId: '',
      productoId: '',
      cantidad: 1,
      precio: 0
    };
    this.buscadorCliente = '';
    this.mostrarModalVenta = true;
  }

  /**
   * Cierra modal de venta
   */
  cerrarModalVenta() {
    this.mostrarModalVenta = false;
    this.modalVenta = {
      clienteId: '',
      vendedorId: '',
      productoId: '',
      cantidad: 1,
      precio: 0
    };
  }

  /**
   * Cuando se selecciona un producto, carga su precio automáticamente
   */
  onProductoSeleccionado() {
    if (this.modalVenta.productoId) {
      const producto = this.productos.find((p: any) => p.id === parseInt(this.modalVenta.productoId));
      if (producto) {
        this.modalVenta.precio = producto.unitPrice || producto.price || 0;
      }
    }
  }

  /**
   * Registra una nueva venta desde el modal
   */
  guardarNuevaVenta() {
    // Validaciones
    if (!this.modalVenta.clienteId || !this.modalVenta.vendedorId || !this.modalVenta.productoId || this.modalVenta.cantidad <= 0) {
      Swal.fire('Error', 'Por favor completa todos los campos correctamente', 'error');
      return;
    }

    if (this.modalVenta.precio <= 0) {
      Swal.fire('Error', 'El precio debe ser mayor a 0', 'error');
      return;
    }

    const saleData = {
      sellerId: parseInt(this.modalVenta.vendedorId),
      clientId: parseInt(this.modalVenta.clienteId),
      details: [
        {
          productId: parseInt(this.modalVenta.productoId),
          quantity: this.modalVenta.cantidad,
          unitPrice: this.modalVenta.precio
        }
      ]
    };

    this.api.crearVenta(saleData).subscribe({
      next: (result: any) => {
        Swal.fire('Éxito', 'Venta registrada correctamente', 'success');
        this.cerrarModalVenta();
        this.cargarVentas();
      },
      error: (error: any) => {
        console.error('Error completo:', error);
        console.error('error.error:', error.error);

        // Intentar obtener el mensaje de error de diferentes estructuras
        let mensajeError = 'Error al registrar venta';

        // Estructura: { error: "mensaje" } (si error.error es string)
        if (typeof error.error === 'string') {
          mensajeError = error.error;
        }
        // Estructura: { error: { error: "mensaje" } }
        else if (error.error?.error) {
          mensajeError = error.error.error;
        }
        // Estructura: { error: { message: "mensaje" } }
        else if (error.error?.message) {
          mensajeError = error.error.message;
        }
        // Estructura anidada
        else if (error.error?.details?.error) {
          mensajeError = error.error.details.error;
        }
        // Error nativo
        else if (error.message) {
          mensajeError = error.message;
        }

        // Mostrar error con formato mejorado
        Swal.fire({
          title: 'Error al Registrar Venta',
          html: `<div style="text-align: left;"><p>${mensajeError}</p></div>`,
          icon: 'error',
          confirmButtonText: 'Aceptar',
          confirmButtonColor: '#dc3545'
        });
      }
    });
  }

  /**
   * Abre modal para buscar ventas por vendedor
   */
  abrirModalBuscador() {
    this.sellerIdBuscador = this.sellerId;
    this.mostrarModalBuscador = true;
  }

  /**
   * Cierra modal de búsqueda
   */
  cerrarModalBuscador() {
    this.mostrarModalBuscador = false;
  }

  /**
   * Busca ventas del vendedor desde el modal
   */
  buscarDesdeModal() {
    if (this.sellerIdBuscador && this.sellerIdBuscador > 0) {
      this.sellerId = this.sellerIdBuscador;
      this.cargarVentas();
      this.cerrarModalBuscador();
    } else {
      Swal.fire('Error', 'Ingresa un ID de vendedor válido', 'error');
    }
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
