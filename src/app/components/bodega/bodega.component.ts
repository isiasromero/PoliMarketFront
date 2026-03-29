import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataTableComponent, TableColumn, TableAction } from '../shared/data-table/data-table.component';
import { PolimarketService } from '../../services/polimarket.service';
import Swal from 'sweetalert2';

/**
 * Componente de Bodega
 * Gestiona el inventario de productos y stock
 */
@Component({
  selector: 'app-bodega',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent],
  templateUrl: './bodega.component.html',
  styleUrl: './bodega.component.css'
})
export class BodegaComponent implements OnInit {
  // ========== DATOS ==========
  productos: any[] = [];
  stock: any[] = [];
  loading = false;
  activeTab: string = 'productos';
  productoEditando: any = null;

  // ========== MODALES ==========
  mostrarModalCrear = false;
  mostrarModalEditar = false;
  formProducto: any = {
    nombre: '',
    precio: 0,
    stockMinimo: 0,
    cantidad: 0,
    bodega: ''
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
      key: 'name',
      label: 'Nombre Producto',
      sortable: true,
      searchable: true
    },
    {
      key: 'category',
      label: 'Categoría',
      width: '120px',
      sortable: true
    },
    {
      key: 'price',
      label: 'Precio Unitario',
      width: '140px',
      sortable: true,
      template: 'currency'
    },
    {
      key: 'warehouse',
      label: 'Bodega',
      width: '100px',
      sortable: true
    },
    {
      key: 'quantity',
      label: 'Cantidad',
      width: '100px',
      sortable: true
    },
    {
      key: 'minimumStock',
      label: 'Stock Mínimo',
      width: '120px',
      sortable: true
    }
  ];

  tableActions: TableAction[] = [
    {
      type: 'view',
      icon: 'fa-eye',
      label: 'Ver Detalles',
      color: 'btn-outline-info'
    },
    {
      type: 'edit',
      icon: 'fa-pencil',
      label: 'Editar',
      color: 'btn-outline-warning'
    },
    {
      type: 'delete',
      icon: 'fa-trash',
      label: 'Eliminar',
      color: 'btn-outline-danger'
    },
    {
      type: 'reorder',
      icon: 'fa-shopping-cart',
      label: 'Reabastecer',
      color: 'btn-outline-success'
    }
  ];

  constructor(private api: PolimarketService) {}

  ngOnInit() {
    this.cargarProductos();
    this.cargarStock();
  }

  /**
   * Carga la lista de todos los productos
   */
  cargarProductos() {
    this.loading = true;
    this.api.getProductos().subscribe({
      next: (data) => {
        this.productos = data;
        this.loading = false;
      },
      error: (error) => {
        console.error('Error cargando productos:', error);
        this.loading = false;
      }
    });
  }

  /**
   * Carga el stock por producto y almacén
   */
  cargarStock() {
    this.loading = true;
    this.api.getStock().subscribe({
      next: (data) => {
        this.stock = data;
        this.loading = false;
      },
      error: (error) => {
        console.error('Error cargando stock:', error);
        this.loading = false;
      }
    });
  }


  /**
   * Maneja las acciones del tabla
   */
  onTableAction(event: { action: TableAction; row: any; rowIndex: number }) {
    const { action, row } = event;

    if (action.type === 'view') {
      this.verDetalles(row);
    } else if (action.type === 'edit') {
      this.abrirModalEditarProducto(row);
    } else if (action.type === 'delete') {
      this.confirmarEliminar(row);
    } else if (action.type === 'reorder') {
      this.reabastecerProducto(row);
    }
  }

  /**
   * Muestra los detalles de un producto
   */
  private verDetalles(producto: any) {
    const deficit = Math.max(0, producto.minimumStock - producto.quantity);
    Swal.fire({
      title: `Detalles: ${producto.name}`,
      html: `
        <div class="text-start">
          <div class="row g-3 mt-2">
            <div class="col-6">
              <strong class="d-block text-secondary" style="font-size: 0.85rem;">ID</strong>
              <span>#${producto.id}</span>
            </div>
            <div class="col-6">
              <strong class="d-block text-secondary" style="font-size: 0.85rem;">Bodega</strong>
              <span>${producto.warehouse || 'N/A'}</span>
            </div>
            <div class="col-6">
              <strong class="d-block text-secondary" style="font-size: 0.85rem;">Cantidad Actual</strong>
              <span>${producto.quantity} unidades</span>
            </div>
            <div class="col-6">
              <strong class="d-block text-secondary" style="font-size: 0.85rem;">Stock Mínimo</strong>
              <span>${producto.minimumStock} unidades</span>
            </div>
            <div class="col-6">
              <strong class="d-block text-secondary" style="font-size: 0.85rem;">Precio Unitario</strong>
              <span>$${producto.price || producto.unitPrice || 0}</span>
            </div>
            <div class="col-6">
              <strong class="d-block text-secondary" style="font-size: 0.85rem;">Déficit</strong>
              <span>${deficit} unidades</span>
            </div>
          </div>
        </div>
      `,
      icon: 'info',
      confirmButtonText: 'Cerrar'
    });
  }

  /**
   * Genera una orden de compra para reabastecer
   */
  private reabastecerProducto(producto: any) {
    const deficit = Math.max(0, producto.minimumStock - producto.quantity);
    Swal.fire({
      title: `Reabastecer: ${producto.name}`,
      html: `
        <div class="text-start">
          <div class="mb-3">
            <strong class="d-block text-secondary mb-2">Cantidad a Reabastecer:</strong>
            <span class="badge badge-success" style="font-size: 1rem; padding: 0.5rem 1rem;">${deficit} unidades</span>
          </div>
          <div class="mb-3">
            <strong class="d-block text-secondary mb-2">Stock Actual:</strong>
            <span>${producto.quantity} unidades</span>
          </div>
          <div class="mb-3">
            <strong class="d-block text-secondary mb-2">Stock Mínimo:</strong>
            <span>${producto.minimumStock} unidades</span>
          </div>
        </div>
      `,
      icon: 'info',
      confirmButtonText: 'Crear Orden de Compra',
      confirmButtonColor: '#0dcaf0'
    }).then((result) => {
      if (result.isConfirmed) {
        Swal.fire('Éxito', `Orden de compra creada para reabastecer ${deficit} unidades de ${producto.name}`, 'success');
      }
    });
  }

  /**
   * Abre modal para crear un nuevo producto
   */
  abrirModalNuevoProducto() {
    this.formProducto = {
      nombre: '',
      precio: 0,
      stockMinimo: 0,
      cantidad: 0,
      bodega: ''
    };
    this.mostrarModalCrear = true;
  }

  /**
   * Cierra modal de crear
   */
  cerrarModalCrear() {
    this.mostrarModalCrear = false;
  }

  /**
   * Valida y crea producto
   */
  guardarNuevoProducto() {
    if (!this.formProducto.nombre?.trim()) {
      Swal.fire('Error', 'El nombre del producto es obligatorio', 'error');
      return;
    }
    if (this.formProducto.precio <= 0) {
      Swal.fire('Error', 'El precio debe ser mayor a 0', 'error');
      return;
    }
    if (this.formProducto.stockMinimo <= 0) {
      Swal.fire('Error', 'El stock mínimo debe ser mayor a 0', 'error');
      return;
    }

    this.crearNuevoProducto(
      this.formProducto.nombre,
      this.formProducto.precio,
      this.formProducto.stockMinimo,
      this.formProducto.cantidad,
      this.formProducto.bodega
    );
    this.cerrarModalCrear();
  }

  /**
   * Registra un nuevo producto
   */
  private crearNuevoProducto(nombre: string, precio: number, stockMinimo: number, cantidad: number, bodega: string) {
    const producto = {
      name: nombre,
      unitPrice: precio,
      minimumStock: stockMinimo,
      initialQuantity: cantidad,
      warehouseId: 1,
      description: `Producto: ${nombre}`,
      category: 'General'
    };

    this.api.crearProducto(producto).subscribe({
      next: (result: any) => {
        Swal.fire('Éxito', 'Producto creado correctamente', 'success');
        this.cargarProductos();
      },
      error: (error: any) => {
        Swal.fire('Error', error.error?.message || 'Error al crear producto', 'error');
      }
    });
  }

  /**
   * Abre modal para editar un producto existente
   */
  abrirModalEditarProducto(producto: any) {
    this.productoEditando = { ...producto };
    this.formProducto = {
      nombre: producto.name || '',
      precio: producto.price || producto.unitPrice || 0,
      stockMinimo: producto.minimumStock || 0,
      cantidad: producto.quantity || 0,
      bodega: producto.warehouse || ''
    };
    this.mostrarModalEditar = true;
  }

  /**
   * Cierra modal de editar
   */
  cerrarModalEditar() {
    this.mostrarModalEditar = false;
    this.productoEditando = null;
  }

  /**
   * Valida y guarda cambios del producto
   */
  guardarCambiosProducto() {
    if (!this.formProducto.nombre?.trim()) {
      Swal.fire('Error', 'El nombre del producto es obligatorio', 'error');
      return;
    }
    if (this.formProducto.precio <= 0) {
      Swal.fire('Error', 'El precio debe ser mayor a 0', 'error');
      return;
    }
    if (this.formProducto.stockMinimo <= 0) {
      Swal.fire('Error', 'El stock mínimo debe ser mayor a 0', 'error');
      return;
    }

    this.guardarProductoEditado(
      this.productoEditando.id,
      this.formProducto.nombre,
      this.formProducto.precio,
      this.formProducto.stockMinimo,
      this.formProducto.cantidad,
      this.formProducto.bodega
    );
    this.cerrarModalEditar();
  }

  /**
   * Guarda los cambios del producto editado
   */
  private guardarProductoEditado(id: number, nombre: string, precio: number, stockMinimo: number, cantidad: number, bodega: string) {
    const productoActualizado = {
      name: nombre,
      unitPrice: precio,
      minimumStock: stockMinimo,
      quantity: cantidad,
      warehouse: bodega
    };

    this.api.actualizarProducto(id, productoActualizado).subscribe({
      next: (result: any) => {
        Swal.fire('Éxito', 'Producto actualizado correctamente', 'success');
        this.cargarProductos();
      },
      error: (error: any) => {
        Swal.fire('Error', error.error?.message || 'Error al actualizar producto', 'error');
      }
    });
  }

  /**
   * Muestra confirmación antes de eliminar un producto
   */
  private confirmarEliminar(producto: any) {
    Swal.fire({
      title: `Eliminar: ${producto.name}`,
      text: '¿Estás seguro de que deseas eliminar este producto? Esta acción no se puede deshacer.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc3545',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    }).then((result) => {
      if (result.isConfirmed) {
        this.eliminarProducto(producto.id);
      }
    });
  }

  /**
   * Elimina un producto del inventario
   */
  private eliminarProducto(id: number) {
    this.api.eliminarProducto(id).subscribe({
      next: (result: any) => {
        Swal.fire('Éxito', 'Producto eliminado correctamente', 'success');
        this.cargarProductos();
      },
      error: (error: any) => {
        Swal.fire('Error', error.error?.message || 'Error al eliminar producto', 'error');
      }
    });
  }
}
