import { Injectable } from '@angular/core';
import axios, { AxiosInstance } from 'axios';
import { Observable, from } from 'rxjs';
import { map, catchError } from 'rxjs/operators';

/**
 * Servicio para conectar con la API REST de PoliMarket
 * Maneja todas las llamadas HTTP a los 5 módulos del sistema
 */
@Injectable({
  providedIn: 'root'
})
export class PolimarketService {
  private api: AxiosInstance;
  private baseURL = 'http://localhost:3000/api';

  constructor() {
    this.api = axios.create({
      baseURL: this.baseURL,
      headers: {
        'Content-Type': 'application/json'
      }
    });
  }

  // ========== VENTAS ==========

  /**
   * Obtener todos los vendedores
   */
  getVendedores(): Observable<any[]> {
    // Usamos alias en /tasks/sellers para mayor compatibilidad
    return from(this.api.get('/tasks/sellers')).pipe(
      map(response => response.data),
      catchError(error => {
        console.error('Error obteniendo vendedores:', error);
        throw error;
      })
    );
  }

  /**
   * Obtener todos los clientes
   */
  getClientes(): Observable<any[]> {
    return from(this.api.get('/sales/clients')).pipe(
      map(response => response.data),
      catchError(error => {
        console.error('Error obteniendo clientes:', error);
        throw error;
      })
    );
  }

  /**
   * Obtener un cliente por ID
   */
  getCliente(clientId: number): Observable<any> {
    return from(this.api.get(`/sales/clients/${clientId}`)).pipe(
      map(response => response.data),
      catchError(error => {
        console.error('Error obteniendo cliente:', error);
        throw error;
      })
    );
  }

  /**
   * Crear un nuevo cliente
   */
  crearCliente(cliente: any): Observable<any> {
    return from(this.api.post('/sales/clients', cliente)).pipe(
      map(response => response.data),
      catchError(error => {
        console.error('Error creando cliente:', error);
        throw error;
      })
    );
  }

  /**
   * Actualizar un cliente existente
   */
  actualizarCliente(clientId: number, cliente: any): Observable<any> {
    return from(this.api.patch(`/sales/clients/${clientId}`, cliente)).pipe(
      map(response => response.data),
      catchError(error => {
        console.error('Error actualizando cliente:', error);
        throw error;
      })
    );
  }

  /**
   * Eliminar un cliente
   */
  eliminarCliente(clientId: number): Observable<any> {
    return from(this.api.delete(`/sales/clients/${clientId}`)).pipe(
      map(response => response.data),
      catchError(error => {
        console.error('Error eliminando cliente:', error);
        throw error;
      })
    );
  }

  /**
   * Obtener ventas por vendedor
   */
  getVentasPorVendedor(sellerId: number): Observable<any[]> {
    return from(this.api.get(`/sales/seller/${sellerId}`)).pipe(
      map(response => response.data),
      catchError(error => {
        console.error('Error obteniendo ventas:', error);
        throw error;
      })
    );
  }

  /**
   * Obtener disponibilidad de producto
   */
  getDisponibilidad(productId: number): Observable<any[]> {
    return from(this.api.get(`/sales/availability/${productId}`)).pipe(
      map(response => response.data),
      catchError(error => {
        console.error('Error obteniendo disponibilidad:', error);
        throw error;
      })
    );
  }

  /**
   * Verificar stock disponible
   */
  verificarStock(productId: number, quantity: number): Observable<any> {
    return from(this.api.get('/sales/stock/verify', {
      params: { productId, quantity }
    })).pipe(
      map(response => response.data),
      catchError(error => {
        console.error('Error verificando stock:', error);
        throw error;
      })
    );
  }

  /**
   * Crear una nueva venta
   */
  crearVenta(venta: any): Observable<any> {
    return from(this.api.post('/sales', venta)).pipe(
      map(response => response.data),
      catchError(error => {
        console.error('Error creando venta:', error);
        throw error;
      })
    );
  }

  // ========== INVENTARIO ==========

  /**
   * Obtener todos los productos
   * Nota: El backend GET /inventory/products solo retorna información básica del producto
   * Para obtener stock y cantidad, necesitamos llamar a GET /inventory/stock
   */
  getProductos(): Observable<any[]> {
    return from(this.api.get('/inventory/products')).pipe(
      map(response => {
        const data = Array.isArray(response.data) ? response.data : (response.data?.data || []);
        return data;
      }),
      catchError(error => {
        console.error('Error obteniendo productos:', error);
        throw error;
      })
    );
  }

  /**
   * Crear un nuevo producto
   */
  crearProducto(producto: any): Observable<any> {
    return from(this.api.post('/inventory/products', producto)).pipe(
      map(response => response.data),
      catchError(error => {
        console.error('Error creando producto:', error);
        throw error;
      })
    );
  }

  /**
   * Actualizar un producto existente
   */
  actualizarProducto(id: number, producto: any): Observable<any> {
    return from(this.api.put(`/inventory/products/${id}`, producto)).pipe(
      map(response => response.data),
      catchError(error => {
        console.error('Error actualizando producto:', error);
        throw error;
      })
    );
  }

  /**
   * Eliminar un producto
   */
  eliminarProducto(id: number): Observable<any> {
    return from(this.api.delete(`/inventory/products/${id}`)).pipe(
      map(response => response.data),
      catchError(error => {
        console.error('Error eliminando producto:', error);
        throw error;
      })
    );
  }

  /**
   * Obtener stock por producto y almacén
   * Retorna los datos crudos del stock sin enriquecimiento
   * El componente se encargará de enriquecer con datos de productos y bodegas
   */
  getStock(): Observable<any[]> {
    return from(this.api.get('/inventory/stock')).pipe(
      map(response => {
        const data = Array.isArray(response.data) ? response.data : (response.data?.data || []);
        return data;
      }),
      catchError(error => {
        console.error('Error obteniendo stock:', error);
        throw error;
      })
    );
  }

  /**
   * Obtener productos bajo stock mínimo
   */
  getProductosBajoStock(): Observable<any[]> {
    return from(this.api.get('/inventory/low-stock')).pipe(
      map(response => response.data),
      catchError(error => {
        console.error('Error obteniendo productos bajo stock:', error);
        throw error;
      })
    );
  }

  /**
   * Registrar entrada de producto
   */
  registrarEntrada(entrada: any): Observable<any> {
    return from(this.api.post('/inventory/entry', entrada)).pipe(
      map(response => response.data),
      catchError(error => {
        console.error('Error registrando entrada:', error);
        // Extraer el error message desde la respuesta del servidor
        if (error.response && error.response.data && error.response.data.error) {
          throw { error: { message: error.response.data.error } };
        }
        throw error;
      })
    );
  }

  /**
   * Registrar salida de producto
   */
  registrarSalida(salida: any): Observable<any> {
    return from(this.api.post('/inventory/exit', salida)).pipe(
      map(response => response.data),
      catchError(error => {
        console.error('Error registrando salida:', error);
        // Extraer el error message desde la respuesta del servidor
        if (error.response && error.response.data && error.response.data.error) {
          throw { error: { message: error.response.data.error } };
        }
        throw error;
      })
    );
  }

  // ========== PROVEEDORES ==========

  /**
   * Obtener todos los proveedores
   */
  getProveedores(): Observable<any[]> {
    return from(this.api.get('/suppliers')).pipe(
      map(response => response.data),
      catchError(error => {
        console.error('Error obteniendo proveedores:', error);
        throw error;
      })
    );
  }

  /**
   * Crear orden de compra
   */
  crearOrdenCompra(orden: any): Observable<any> {
    return from(this.api.post('/suppliers/purchase-orders', orden)).pipe(
      map(response => response.data),
      catchError(error => {
        console.error('Error creando orden de compra:', error);
        throw error;
      })
    );
  }

  /**
   * Obtener todas las órdenes de compra
   */
  getOrdenesCompra(): Observable<any[]> {
    return from(this.api.get('/suppliers/purchase-orders')).pipe(
      map(response => response.data),
      catchError(error => {
        console.error('Error obteniendo órdenes de compra:', error);
        throw error;
      })
    );
  }

  /**
   * Recibir orden de compra
   */
  recibirOrdenCompra(orderId: number): Observable<any> {
    return from(this.api.patch(`/suppliers/purchase-orders/${orderId}/receive`, {})).pipe(
      map(response => response.data),
      catchError(error => {
        console.error('Error recibiendo orden:', error);
        throw error;
      })
    );
  }

  /**
   * Actualizar orden de compra
   */
  actualizarOrdenCompra(orderId: number, orden: any): Observable<any> {
    return from(this.api.patch(`/suppliers/purchase-orders/${orderId}`, orden)).pipe(
      map(response => response.data),
      catchError(error => {
        console.error('Error actualizando orden:', error);
        throw error;
      })
    );
  }

  /**
   * Cancelar orden de compra
   */
  cancelarOrdenCompra(orderId: number): Observable<any> {
    return from(this.api.delete(`/suppliers/purchase-orders/${orderId}`)).pipe(
      map(response => response.data),
      catchError(error => {
        console.error('Error cancelando orden:', error);
        throw error;
      })
    );
  }

  /**
   * Crear un nuevo proveedor
   */
  crearProveedor(proveedor: any): Observable<any> {
    return from(this.api.post('/suppliers', proveedor)).pipe(
      map(response => response.data),
      catchError(error => {
        console.error('Error creando proveedor:', error);
        throw error;
      })
    );
  }

  /**
   * Actualizar un proveedor existente
   */
  actualizarProveedor(id: number, proveedor: any): Observable<any> {
    return from(this.api.patch(`/suppliers/${id}`, proveedor)).pipe(
      map(response => response.data),
      catchError(error => {
        console.error('Error actualizando proveedor:', error);
        throw error;
      })
    );
  }

  /**
   * Eliminar un proveedor
   */
  eliminarProveedor(id: number): Observable<any> {
    return from(this.api.delete(`/suppliers/${id}`)).pipe(
      map(response => response.data),
      catchError(error => {
        console.error('Error eliminando proveedor:', error);
        throw error;
      })
    );
  }

  // ========== ENTREGAS ==========

  /**
   * Obtener entregas pendientes
   */
  getEntregasPendientes(): Observable<any[]> {
    return from(this.api.get('/deliveries/pending')).pipe(
      map(response => response.data),
      catchError(error => {
        console.error('Error obteniendo entregas pendientes:', error);
        throw error;
      })
    );
  }

  /**
   * Crear entrega
   */
  crearEntrega(entrega: any): Observable<any> {
    return from(this.api.post('/deliveries', entrega)).pipe(
      map(response => response.data),
      catchError(error => {
        console.error('Error creando entrega:', error);
        throw error;
      })
    );
  }

  /**
   * Despachar entrega
   */
  despacharEntrega(deliveryId: number): Observable<any> {
    return from(this.api.patch(`/deliveries/${deliveryId}/dispatch`, {})).pipe(
      map(response => response.data),
      catchError(error => {
        console.error('Error despachando entrega:', error);
        throw error;
      })
    );
  }

  /**
   * Confirmar entrega
   */
  confirmarEntrega(deliveryId: number): Observable<any> {
    return from(this.api.patch(`/deliveries/${deliveryId}/confirm`, {})).pipe(
      map(response => response.data),
      catchError(error => {
        console.error('Error confirmando entrega:', error);
        throw error;
      })
    );
  }

  // ========== ADMIN / RRHH ==========

  /**
   * Validar acceso de vendedor
   */
  validarAcceso(sellerId: string, system: string): Observable<any> {
    return from(this.api.get('/admin/access/validate', {
      params: { sellerId, system }
    })).pipe(
      map(response => response.data),
      catchError(error => {
        console.error('Error validando acceso:', error);
        throw error;
      })
    );
  }

  /**
   * Crear autorización
   */
  crearAutorizacion(autorizacion: any): Observable<any> {
    return from(this.api.post('/admin/authorizations', autorizacion)).pipe(
      map(response => response.data),
      catchError(error => {
        console.error('Error creando autorización:', error);
        throw error;
      })
    );
  }

  /**
   * Obtener todas las autorizaciones en el sistema
   */
  obtenerTodasAutorizaciones(): Observable<any[]> {
    return from(this.api.get(`/admin/authorizations`)).pipe(
      map(response => response.data),
      catchError(error => {
        console.error('Error obteniendo autorizaciones:', error);
        throw error;
      })
    );
  }

  /**
   * Obtener autorizaciones de vendedor
   */
  getAutorizacionesVendedor(sellerId: number): Observable<any[]> {
    return from(this.api.get(`/admin/authorizations/seller/${sellerId}`)).pipe(
      map(response => response.data),
      catchError(error => {
        console.error('Error obteniendo autorizaciones:', error);
        throw error;
      })
    );
  }

  /**
   * Revocar autorización
   */
  revocarAutorizacion(authorizationId: number): Observable<any> {
    return from(this.api.delete(`/admin/authorizations/${authorizationId}`)).pipe(
      map(response => response.data),
      catchError(error => {
        console.error('Error revocando autorización:', error);
        throw error;
      })
    );
  }

  // ========== TAREAS ==========

  /**
   * Obtener todas las tareas (sin filtro)
   * Mapea los campos del backend al formato del frontend
   */
  getTodas(): Observable<any[]> {
    return from(this.api.get('/tasks')).pipe(
      map(response => {
        // Backend devuelve array directamente en response.data
        const data = Array.isArray(response.data) ? response.data : (response.data?.data || []);
        console.log('getTodas - raw data:', data);
        const mapped = data.map((tarea: any) => ({
          id: tarea.idTarea,
          sellerId: tarea.idVendedor,
          title: tarea.titulo,
          description: tarea.descripcion,
          type: tarea.tipo,
          status: tarea.estado,
          priority: tarea.prioridad,
          dueDate: tarea.fechaVencimiento,
          createdAt: tarea.fechaCreacion,
          completionDate: tarea.fechaCompletacion
        }));
        console.log('getTodas - mapped:', mapped);
        return mapped;
      }),
      catchError(error => {
        console.error('Error obteniendo tareas:', error);
        throw error;
      })
    );
  }

  /**
   * Obtener tareas por vendedor
   * Mapea los campos del backend al formato del frontend
   */
  getTareasPorVendedor(sellerId: number): Observable<any[]> {
    return from(this.api.get(`/tasks/seller/${sellerId}`)).pipe(
      map(response => {
        const data = Array.isArray(response.data) ? response.data : (response.data?.data || []);
        return data.map((tarea: any) => ({
          id: tarea.idTarea,
          sellerId: tarea.idVendedor,
          title: tarea.titulo,
          description: tarea.descripcion,
          type: tarea.tipo,
          status: tarea.estado,
          priority: tarea.prioridad,
          dueDate: tarea.fechaVencimiento,
          createdAt: tarea.fechaCreacion,
          completionDate: tarea.fechaCompletacion
        }));
      }),
      catchError(error => {
        console.error('Error obteniendo tareas:', error);
        throw error;
      })
    );
  }

  /**
   * Crear una nueva tarea
   */
  crearTarea(tarea: any): Observable<any> {
    return from(this.api.post('/tasks', tarea)).pipe(
      map(response => response.data),
      catchError(error => {
        console.error('Error creando tarea:', error);
        throw error;
      })
    );
  }

  /**
   * Iniciar una tarea
   */
  iniciarTarea(taskId: number): Observable<any> {
    return from(this.api.patch(`/tasks/${taskId}/start`, {})).pipe(
      map(response => response.data),
      catchError(error => {
        console.error('Error iniciando tarea:', error);
        throw error;
      })
    );
  }

  /**
   * Completar una tarea
   */
  completarTarea(taskId: number): Observable<any> {
    return from(this.api.patch(`/tasks/${taskId}/complete`, {})).pipe(
      map(response => response.data),
      catchError(error => {
        console.error('Error completando tarea:', error);
        throw error;
      })
    );
  }
}
