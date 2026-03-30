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
  // Exposer Math para usarlo en el template
  Math = Math;

  // ========== DATOS ==========
  productos: any[] = [];
  stock: any[] = [];
  bodegas: any[] = [
    { id: 1, nombre: 'Bodega Principal' },
    { id: 2, nombre: 'Bodega Secundaria' },
    { id: 3, nombre: 'Almacén Local' }
  ];
  loading = false;
  activeTab: string = 'productos';
  productoEditando: any = null;

  // ========== MODALES ==========
  mostrarModalCrear = false;
  mostrarModalEditar = false;
  mostrarModalEntrada = false;
  mostrarModalSalida = false;
  mostrarModalDetallesProducto = false;
  productoSeleccionado: any = null;
  formProducto: any = {
    nombre: '',
    precio: 0,
    stockMinimo: 0,
    cantidad: 0,
    bodega: ''
  };
  formEntrada: any = {
    productId: '',
    cantidad: 0,
    warehouseId: 1
  };
  formSalida: any = {
    productId: '',
    cantidad: 0,
    warehouseId: 1
  };

  // ========== CONFIGURACIÓN DataTable ==========
  // Columnas para AMBAS tablas (productos y stock)
  // Las columnas de bodega, cantidad y stock mínimo se enriquecen desde stock
  productosColumns: TableColumn[] = [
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

  stockColumns: TableColumn[] = this.productosColumns;

  // Mantener tableColumns para compatibilidad
  tableColumns: TableColumn[] = this.productosColumns;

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
    this.loading = true;
    // Cargar productos primero
    this.api.getProductos().subscribe({
      next: (productosData) => {
        // Luego cargar stock para enriquecer productos
        this.api.getStock().subscribe({
          next: (stockData) => {
            // Enriquecer cada producto con su información de stock
            this.productos = productosData.map((producto: any) => {
              // Buscar el primer registro de stock para este producto
              const stockItem = stockData.find((s: any) => s.productId === producto.id);
              const bodega = this.bodegas.find((b: any) => b.id === stockItem?.warehouseId);

              return {
                ...producto,
                price: producto.unitPrice, // Mapear unitPrice a price para que sea consistente
                warehouse: bodega ? bodega.nombre : 'N/A',
                quantity: stockItem ? stockItem.availableQuantity : 0,
                minimumStock: stockItem ? stockItem.minimumQuantity : 0
              };
            });
            this.loading = false;
          },
          error: (error) => {
            console.error('Error cargando stock:', error);
            this.loading = false;
          }
        });
      },
      error: (error) => {
        console.error('Error cargando productos:', error);
        this.loading = false;
      }
    });
  }

  /**
   * Carga la lista de todos los productos enriquecida con información de stock
   */
  cargarProductos() {
    this.loading = true;
    this.api.getProductos().subscribe({
      next: (productosData) => {
        // Luego cargar stock para enriquecer productos
        this.api.getStock().subscribe({
          next: (stockData) => {
            // Enriquecer cada producto con su información de stock
            this.productos = productosData.map((producto: any) => {
              // Buscar el primer registro de stock para este producto
              const stockItem = stockData.find((s: any) => s.productId === producto.id);
              const bodega = this.bodegas.find((b: any) => b.id === stockItem?.warehouseId);

              return {
                ...producto,
                price: producto.unitPrice, // Mapear unitPrice a price para que sea consistente
                warehouse: bodega ? bodega.nombre : 'N/A',
                quantity: stockItem ? stockItem.availableQuantity : 0,
                minimumStock: stockItem ? stockItem.minimumQuantity : 0
              };
            });
            this.loading = false;
          },
          error: (error) => {
            console.error('Error cargando stock:', error);
            this.loading = false;
          }
        });
      },
      error: (error) => {
        console.error('Error cargando productos:', error);
        this.loading = false;
      }
    });
  }

  /**
   * Carga el stock por producto y almacén, enriquecido con datos de producto y bodega
   */
  cargarStock() {
    this.api.getStock().subscribe({
      next: (data) => {
        // Enriquecer stock con información de productos y bodegas
        this.stock = data.map((stockItem: any) => {
          // Buscar el producto correspondiente en el array de productos
          const producto = this.productos.find((p: any) => p.id === stockItem.productId);
          const bodega = this.bodegas.find((b: any) => b.id === stockItem.warehouseId);

          // Log para debugging
          if (!producto) {
            console.warn(`Producto no encontrado para ID ${stockItem.productId}`);
          }

          return {
            ...stockItem,
            id: stockItem.id,
            name: producto ? producto.name : `Producto #${stockItem.productId}`,
            category: producto ? producto.category : 'Sin categoría',
            price: producto ? producto.unitPrice : 0,
            warehouse: bodega ? bodega.nombre : `Bodega #${stockItem.warehouseId}`,
            quantity: stockItem.availableQuantity,
            minimumStock: stockItem.minimumQuantity
          };
        });
        this.loading = false;
      },
      error: (error) => {
        console.error('Error cargando stock:', error);
        this.loading = false;
      }
    });
  }

  /**
   * Obtiene el nombre de una bodega por su ID
   */
  getNombreBodega(warehouseId: number): string {
    const bodega = this.bodegas.find((b: any) => b.id === warehouseId);
    return bodega?.nombre || `Bodega #${warehouseId}`;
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
   * Abre modal para mostrar los detalles de un producto
   */
  private verDetalles(producto: any) {
    this.productoSeleccionado = { ...producto };
    this.mostrarModalDetallesProducto = true;
  }

  /**
   * Cierra modal de detalles de producto
   */
  cerrarModalDetallesProducto() {
    this.mostrarModalDetallesProducto = false;
    this.productoSeleccionado = null;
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
   * Solo envía los campos permitidos por el backend (name, unitPrice, category, description, primarySupplierId)
   */
  private guardarProductoEditado(id: number, nombre: string, precio: number, stockMinimo: number, cantidad: number, bodega: string) {
    const productoActualizado = {
      name: nombre,
      unitPrice: precio
      // Nota: minimumStock, quantity, warehouse se manejan via stock movements, no via product update
    };

    this.api.actualizarProducto(id, productoActualizado).subscribe({
      next: (result: any) => {
        Swal.fire('Éxito', 'Producto actualizado correctamente', 'success');
        this.cargarProductos();
        this.cargarStock();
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

  /**
   * Abre modal para registrar entrada de productos
   */
  abrirModalEntrada() {
    this.formEntrada = {
      productId: '',
      cantidad: 0,
      warehouseId: 1
    };
    this.mostrarModalEntrada = true;
  }

  /**
   * Cierra modal de entrada
   */
  cerrarModalEntrada() {
    this.mostrarModalEntrada = false;
  }

  /**
   * Registra entrada de productos al inventario
   */
  guardarEntrada() {
    if (!this.formEntrada.productId) {
      Swal.fire('Error', 'Debes seleccionar un producto', 'error');
      return;
    }
    if (this.formEntrada.cantidad <= 0) {
      Swal.fire('Error', 'La cantidad debe ser mayor a 0', 'error');
      return;
    }

    const entrada = {
      productId: parseInt(this.formEntrada.productId),
      quantity: this.formEntrada.cantidad,
      warehouseId: this.formEntrada.warehouseId
    };

    this.api.registrarEntrada(entrada).subscribe({
      next: (result: any) => {
        Swal.fire('Éxito', 'Entrada registrada correctamente', 'success');
        this.cerrarModalEntrada();
        this.cargarProductos();
        this.cargarStock();
      },
      error: (error: any) => {
        Swal.fire('Error', error.error?.message || 'Error al registrar entrada', 'error');
      }
    });
  }

  /**
   * Abre modal para registrar salida de productos
   */
  abrirModalSalida() {
    this.formSalida = {
      productId: '',
      cantidad: 0,
      warehouseId: 1
    };
    this.mostrarModalSalida = true;
  }

  /**
   * Cierra modal de salida
   */
  cerrarModalSalida() {
    this.mostrarModalSalida = false;
  }

  /**
   * Registra salida de productos del inventario
   */
  guardarSalida() {
    if (!this.formSalida.productId) {
      Swal.fire('Error', 'Debes seleccionar un producto', 'error');
      return;
    }
    if (this.formSalida.cantidad <= 0) {
      Swal.fire('Error', 'La cantidad debe ser mayor a 0', 'error');
      return;
    }

    const salida = {
      productId: parseInt(this.formSalida.productId),
      quantity: this.formSalida.cantidad,
      warehouseId: this.formSalida.warehouseId
    };

    this.api.registrarSalida(salida).subscribe({
      next: (result: any) => {
        Swal.fire('Éxito', 'Salida registrada correctamente', 'success');
        this.cerrarModalSalida();
        this.cargarProductos();
        this.cargarStock();
      },
      error: (error: any) => {
        Swal.fire('Error', error.error?.message || 'Error al registrar salida', 'error');
      }
    });
  }
}
