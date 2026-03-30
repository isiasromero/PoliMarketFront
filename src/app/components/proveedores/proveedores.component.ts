import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataTableComponent, TableColumn, TableAction } from '../shared/data-table/data-table.component';
import { PolimarketService } from '../../services/polimarket.service';
import Swal from 'sweetalert2';

/**
 * Componente de Proveedores
 * Gestiona proveedores y órdenes de compra
 */
@Component({
  selector: 'app-proveedores',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent],
  templateUrl: './proveedores.component.html',
  styleUrl: './proveedores.component.css'
})
export class ProveedoresComponent implements OnInit {
  // ========== DATOS ==========
  proveedores: any[] = [];
  ordenesCompra: any[] = [];
  ordenesHistorial: any[] = [];
  productos: any[] = [];
  loading = false;
  activeTab: string = 'proveedores';
  showModalProveedor = false;
  isEditMode = false;
  showModalOrden = false;
  isEditOrderMode = false;
  showModalDetalles = false;
  detallesOrden: any = null;
  modalProveedor = {
    id: null,
    name: '',
    contact: '',
    phone: '',
    email: '',
    address: ''
  };
  modalOrden: any = {
    supplierId: null,
    details: [
      { productId: null, quantity: 1, unitPrice: 0 }
    ]
  };

  // ========== CONFIGURACIÓN TABLA PROVEEDORES ==========
  tableColumns: TableColumn[] = [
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
      key: 'contact',
      label: 'Contacto',
      width: '140px',
      sortable: true,
      searchable: true
    },
    {
      key: 'phone',
      label: 'Teléfono',
      width: '130px',
      sortable: true
    },
    {
      key: 'email',
      label: 'Email',
      sortable: true,
      searchable: true
    },
    {
      key: 'address',
      label: 'Dirección',
      sortable: true,
      searchable: true
    }
  ];

  tableActions: TableAction[] = [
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
      color: 'btn-outline-danger',
      confirmation: true
    }
  ];

  // ========== CONFIGURACIÓN TABLA ÓRDENES DE COMPRA ==========
  ordenesColumns: TableColumn[] = [
    {
      key: 'id',
      label: 'ID Orden',
      width: '80px',
      sortable: true,
      formatter: (value) => `#${value}`
    },
    {
      key: 'supplierName',
      label: 'Proveedor',
      sortable: true,
      searchable: true
    },
    {
      key: 'date',
      label: 'Fecha Creación',
      width: '130px',
      sortable: true,
      template: 'date'
    },
    {
      key: 'totalAmount',
      label: 'Monto Total',
      width: '120px',
      sortable: true,
      template: 'currency'
    },
    {
      key: 'status',
      label: 'Estado',
      width: '120px',
      sortable: true,
      template: 'badge',
      formatter: (value) => this.getStatusText(value),
      badgeColor: (value) => this.getStatusBadgeColor(value)
    }
  ];

  ordenesActions: TableAction[] = [
    {
      type: 'view',
      icon: 'fa-eye',
      label: 'Ver detalles',
      color: 'btn-outline-primary'
    },
    {
      type: 'receive',
      icon: 'fa-check',
      label: 'Marcar recibida',
      color: 'btn-outline-success'
    },
    {
      type: 'cancel',
      icon: 'fa-times',
      label: 'Cancelar',
      color: 'btn-outline-danger',
      confirmation: true
    }
  ];

  constructor(private api: PolimarketService) {}

  ngOnInit() {
    this.cargarProveedores();
    this.cargarOrdenesCompra();
    this.cargarHistorialOrdenes();
  }

  /**
   * Carga la lista de proveedores
   */
  cargarProveedores() {
    this.loading = true;
    this.api.getProveedores().subscribe({
      next: (data) => {
        this.proveedores = data;
        this.loading = false;
      },
      error: (error) => {
        console.error('Error:', error);
        this.loading = false;
      }
    });
  }

  /**
   * Carga las órdenes de compra activas
   */
  cargarOrdenesCompra() {
    this.loading = true;
    this.api.getOrdenesCompra().subscribe({
      next: (data) => {
        this.ordenesCompra = data.map((orden: any) => ({
          ...orden,
          supplierName: orden.supplierName || `Proveedor #${orden.supplierId}`,
          totalAmount: orden.details?.reduce((sum: number, d: any) => sum + (d.quantity * d.unitPrice), 0) || 0
        }));
        this.loading = false;
      },
      error: (error) => {
        console.error('Error cargando órdenes:', error);
        this.loading = false;
      }
    });
  }

  /**
   * Carga el historial de órdenes completadas
   */
  cargarHistorialOrdenes() {
    this.loading = true;
    this.api.getOrdenesCompra().subscribe({
      next: (data) => {
        // Filtra órdenes completadas (RECEIVED) para el historial
        this.ordenesHistorial = data
          .filter((orden: any) => orden.status === 'RECEIVED' || orden.status === 'CANCELLED')
          .map((orden: any) => ({
            ...orden,
            supplierName: orden.supplierName || `Proveedor #${orden.supplierId}`,
            totalAmount: orden.details?.reduce((sum: number, d: any) => sum + (d.quantity * d.unitPrice), 0) || 0
          }));
        this.loading = false;
      },
      error: (error) => {
        console.error('Error cargando historial de órdenes:', error);
        this.loading = false;
      }
    });
  }

  /**
   * Mapea estado de orden a texto
   */
  getStatusText(status: string): string {
    const statusMap: { [key: string]: string } = {
      'PENDING': 'Pendiente',
      'RECEIVED': 'Recibida',
      'CANCELLED': 'Cancelada',
      'IN_TRANSIT': 'En Tránsito'
    };
    return statusMap[status] || status;
  }

  /**
   * Retorna color del badge según estado
   */
  getStatusBadgeColor(status: string): string {
    const colorMap: { [key: string]: string } = {
      'PENDING': 'badge-warning',
      'RECEIVED': 'badge-success',
      'CANCELLED': 'badge-danger',
      'IN_TRANSIT': 'badge-info'
    };
    return colorMap[status] || 'badge-secondary';
  }

  /**
   * Maneja las acciones de la tabla de proveedores
   */
  onTableAction(event: { action: TableAction; row: any; rowIndex: number }) {
    const { action, row } = event;

    if (action.type === 'edit') {
      this.abrirModalEditarProveedor(row);
    } else if (action.type === 'delete') {
      this.eliminarProveedor(row.id);
    }
  }

  /**
   * Maneja las acciones de la tabla de órdenes de compra
   */
  onOrdenAction(event: { action: TableAction; row: any; rowIndex: number }) {
    const { action, row } = event;

    if (action.type === 'view') {
      this.verDetallesOrden(row);
    } else if (action.type === 'receive') {
      this.marcarOrdenRecibida(row.id);
    } else if (action.type === 'cancel') {
      this.cancelarOrden(row.id);
    }
  }

  /**
   * Abre modal para editar los detalles de una orden de compra
   */
  verDetallesOrden(orden: any) {
    this.isEditOrderMode = true;
    this.modalOrden = {
      id: orden.id,
      supplierId: orden.supplierId,
      details: orden.details ? [...orden.details] : [{ productId: null, quantity: 1, unitPrice: 0 }]
    };

    // Cargar productos desde la API
    this.loading = true;
    this.api.getProductos().subscribe({
      next: (data) => {
        this.productos = data || [];
        this.loading = false;
        this.showModalOrden = true;
      },
      error: (error) => {
        console.error('Error cargando productos:', error);
        this.productos = [];
        this.loading = false;
        Swal.fire({
          title: 'Error',
          text: 'No se pudieron cargar los productos',
          icon: 'error',
          confirmButtonText: 'Aceptar'
        });
      }
    });
  }

  /**
   * Cierra el modal de detalles
   */
  cerrarModalDetalles() {
    this.showModalDetalles = false;
    this.detallesOrden = null;
  }

  /**
   * Crea una orden de compra al proveedor
   */
  private crearOrden(supplierId: number) {
    const orden = {
      supplierId: supplierId,
      details: [
        {
          productId: 1,
          quantity: 10,
          unitPrice: 50.00
        }
      ]
    };

    this.api.crearOrdenCompra(orden).subscribe({
      next: (data) => {
        Swal.fire({
          title: 'Éxito',
          text: 'Orden de compra creada: #' + data.id,
          icon: 'success',
          confirmButtonText: 'Aceptar'
        });
        this.cargarProveedores();
        this.cargarOrdenesCompra();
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
   * Marca una orden como recibida
   */
  marcarOrdenRecibida(ordenId: number) {
    this.api.recibirOrdenCompra(ordenId).subscribe({
      next: () => {
        Swal.fire({
          title: 'Éxito',
          text: 'Orden marcada como recibida',
          icon: 'success',
          confirmButtonText: 'Aceptar'
        });
        this.cargarOrdenesCompra();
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
   * Cancela una orden de compra
   */
  cancelarOrden(ordenId: number) {
    this.api.cancelarOrdenCompra(ordenId).subscribe({
      next: () => {
        Swal.fire({
          title: 'Éxito',
          text: 'Orden cancelada',
          icon: 'success',
          confirmButtonText: 'Aceptar'
        });
        this.cargarOrdenesCompra();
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
   * Abre el modal para crear un nuevo proveedor
   */
  abrirModalNuevoProveedor() {
    this.isEditMode = false;
    this.modalProveedor = {
      id: null,
      name: '',
      contact: '',
      phone: '',
      email: '',
      address: ''
    };
    this.showModalProveedor = true;
  }

  /**
   * Abre el modal para editar un proveedor existente
   */
  private abrirModalEditarProveedor(proveedor: any) {
    this.isEditMode = true;
    this.modalProveedor = {
      id: proveedor.id,
      name: proveedor.name || '',
      contact: proveedor.contact || '',
      phone: proveedor.phone || '',
      email: proveedor.email || '',
      address: proveedor.address || ''
    };
    this.showModalProveedor = true;
  }

  /**
   * Cierra el modal de proveedor
   */
  cerrarModal() {
    this.showModalProveedor = false;
  }

  /**
   * Abre el modal para crear una nueva orden de compra
   */
  abrirModalNuevaOrden() {
    this.modalOrden = {
      supplierId: null,
      details: [
        { productId: null, quantity: 1, unitPrice: 0 }
      ]
    };

    // Cargar productos desde la API
    this.loading = true;
    this.api.getProductos().subscribe({
      next: (data) => {
        this.productos = data || [];
        this.loading = false;
        this.showModalOrden = true;
      },
      error: (error) => {
        console.error('Error cargando productos:', error);
        this.productos = [];
        this.loading = false;
        Swal.fire({
          title: 'Error',
          text: 'No se pudieron cargar los productos',
          icon: 'error',
          confirmButtonText: 'Aceptar'
        });
      }
    });
  }

  /**
   * Cierra el modal de orden
   */
  cerrarModalOrden() {
    this.showModalOrden = false;
    this.isEditOrderMode = false;
    this.modalOrden = {
      supplierId: null,
      details: [
        { productId: null, quantity: 1, unitPrice: 0 }
      ]
    };
  }

  /**
   * Agrega una nueva línea al detalle de la orden
   */
  agregarDetalleOrden() {
    this.modalOrden.details.push({
      productId: null,
      quantity: 1,
      unitPrice: 0
    });
  }

  /**
   * Elimina una línea del detalle de la orden
   */
  eliminarDetalleOrden(index: number) {
    if (this.modalOrden.details.length > 1) {
      this.modalOrden.details.splice(index, 1);
    }
  }

  /**
   * Guarda la orden de compra (crear o editar)
   */
  guardarOrden() {
    if (!this.modalOrden.supplierId || this.modalOrden.supplierId <= 0) {
      Swal.fire({
        title: 'Error de validación',
        text: 'Por favor selecciona un proveedor',
        icon: 'error',
        confirmButtonText: 'Aceptar'
      });
      return;
    }

    if (this.modalOrden.details.length === 0 || this.modalOrden.details.some((d: any) => !d.productId || d.quantity <= 0 || d.unitPrice < 0)) {
      Swal.fire({
        title: 'Error de validación',
        text: 'Por favor completa todos los detalles de la orden (Producto, Cantidad, Precio)',
        icon: 'error',
        confirmButtonText: 'Aceptar'
      });
      return;
    }

    // Calcular monto total
    const totalAmount = this.modalOrden.details.reduce((sum: number, d: any) => {
      return sum + ((d.quantity || 0) * (d.unitPrice || 0));
    }, 0);

    if (totalAmount <= 0) {
      Swal.fire({
        title: 'Error de validación',
        text: 'El monto total de la orden debe ser mayor a 0',
        icon: 'error',
        confirmButtonText: 'Aceptar'
      });
      return;
    }

    // Preparar datos para crear/actualizar
    const datosOrden = {
      supplierId: this.modalOrden.supplierId,
      details: this.modalOrden.details
    };

    if (this.isEditOrderMode && this.modalOrden.id) {
      // Editar orden existente
      this.api.actualizarOrdenCompra(this.modalOrden.id, datosOrden).subscribe({
        next: () => {
          Swal.fire({
            title: 'Éxito',
            text: 'Orden de compra actualizada correctamente',
            icon: 'success',
            confirmButtonText: 'Aceptar'
          });
          this.showModalOrden = false;
          this.isEditOrderMode = false;
          this.cargarOrdenesCompra();
          this.cargarHistorialOrdenes();
        },
        error: (error) => {
          console.error('Error:', error);
          Swal.fire({
            title: 'Error',
            text: error.response?.data?.message || error.message || 'No se pudo actualizar la orden',
            icon: 'error',
            confirmButtonText: 'Aceptar'
          });
        }
      });
    } else {
      // Crear nueva orden
      this.api.crearOrdenCompra(datosOrden).subscribe({
        next: () => {
          Swal.fire({
            title: 'Éxito',
            text: 'Orden de compra creada correctamente',
            icon: 'success',
            confirmButtonText: 'Aceptar'
          });
          this.showModalOrden = false;
          this.cargarOrdenesCompra();
        },
        error: (error) => {
          console.error('Error:', error);
          Swal.fire({
            title: 'Error',
            text: error.response?.data?.message || error.message || 'No se pudo crear la orden',
            icon: 'error',
            confirmButtonText: 'Aceptar'
          });
        }
      });
    }
  }

  /**
   * Guarda el proveedor (crear o editar)
   */
  guardarProveedor() {
    // Validación
    if (!this.modalProveedor.name || !this.modalProveedor.contact || !this.modalProveedor.phone) {
      Swal.fire({
        title: 'Error de validación',
        text: 'Por favor completa los campos requeridos: Nombre, Contacto y Teléfono',
        icon: 'error',
        confirmButtonText: 'Aceptar'
      });
      return;
    }

    const datos = {
      name: this.modalProveedor.name,
      contact: this.modalProveedor.contact,
      phone: this.modalProveedor.phone,
      email: this.modalProveedor.email || undefined,
      address: this.modalProveedor.address || undefined
    };

    if (this.isEditMode && this.modalProveedor.id) {
      // Editar
      this.api.actualizarProveedor(this.modalProveedor.id as unknown as number, datos).subscribe({
        next: () => {
          Swal.fire({
            title: 'Éxito',
            text: 'Proveedor actualizado correctamente',
            icon: 'success',
            confirmButtonText: 'Aceptar'
          });
          this.showModalProveedor = false;
          this.cargarProveedores();
        },
        error: (error) => {
          console.error('Error:', error);
          Swal.fire({
            title: 'Error',
            text: error.response?.data?.message || error.message || 'No se pudo actualizar el proveedor',
            icon: 'error',
            confirmButtonText: 'Aceptar'
          });
        }
      });
    } else {
      // Crear
      this.api.crearProveedor(datos).subscribe({
        next: () => {
          Swal.fire({
            title: 'Éxito',
            text: 'Proveedor creado correctamente',
            icon: 'success',
            confirmButtonText: 'Aceptar'
          });
          this.showModalProveedor = false;
          this.cargarProveedores();
        },
        error: (error) => {
          console.error('Error:', error);
          Swal.fire({
            title: 'Error',
            text: error.response?.data?.message || error.message || 'No se pudo crear el proveedor',
            icon: 'error',
            confirmButtonText: 'Aceptar'
          });
        }
      });
    }
  }

  /**
   * Elimina un proveedor del sistema
   */
  private eliminarProveedor(id: number) {
    this.api.eliminarProveedor(id).subscribe({
      next: () => {
        Swal.fire({
          title: 'Éxito',
          text: 'Proveedor eliminado correctamente',
          icon: 'success',
          confirmButtonText: 'Aceptar'
        });
        this.cargarProveedores();
      },
      error: (error) => {
        console.error('Error:', error);
        Swal.fire({
          title: 'Error',
          text: error.response?.data?.message || error.message || 'No se pudo eliminar el proveedor',
          icon: 'error',
          confirmButtonText: 'Aceptar'
        });
      }
    });
  }
}
