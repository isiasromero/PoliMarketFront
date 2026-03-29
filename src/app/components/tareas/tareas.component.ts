import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataTableComponent, TableColumn, TableAction } from '../shared/data-table/data-table.component';
import { PolimarketService } from '../../services/polimarket.service';
import Swal from 'sweetalert2';

/**
 * Componente de Tareas Asignadas
 * Gestiona tareas y actividades asignadas a vendedores
 */
@Component({
  selector: 'app-tareas',
  standalone: true,
  imports: [CommonModule, FormsModule, DataTableComponent],
  templateUrl: './tareas.component.html',
  styleUrl: './tareas.component.css'
})
export class TareasComponent implements OnInit {
  // ========== DATOS ==========
  tareas: any[] = [];
  tareasOriginales: any[] = [];
  loading = false;
  filterStatus = '';
  vendedores: any[] = [];
  loadingVendedores = false;
  sellerId: number | null = null;

  // ========== MODAL CREACIÓN ==========
  formTarea: any = {
    sellerId: null,
    title: '',
    description: '',
    type: 'VENTA',
    priority: 'MEDIA',
    dueDate: ''
  };

  // ========== MODAL DETALLES ==========
  selectedTarea: any = null;

  // ========== MODAL CONFIRMAR COMPLETAR ==========
  isConfirmCompleteOpen = false;
  tareaCompletarId: number | null = null;

  // Notificaciones: SweetAlert para éxito/error

  // ========== CONFIGURACIÓN DataTable ==========
  tableColumns: TableColumn[] = [
    {
      key: 'id',
      label: 'ID',
      width: '70px',
      sortable: true,
      formatter: (value) => `#${value}`
    },
    {
      key: 'title',
      label: 'Título',
      sortable: true,
      searchable: true
    },
    {
      key: 'sellerId',
      label: 'Vendedor',
      width: '150px',
      sortable: true,
      formatter: (value) => this.getVendedorName(value)
    },
    {
      key: 'type',
      label: 'Tipo',
      width: '110px',
      sortable: true,
      formatter: (value) => this.getTipoText(value),
      template: 'badge',
      badgeColor: (value) => this.getTipoBadgeColor(value)
    },
    {
      key: 'dueDate',
      label: 'Vencimiento',
      width: '120px',
      sortable: true,
      template: 'date'
    },
    {
      key: 'priority',
      label: 'Prioridad',
      width: '95px',
      sortable: true,
      formatter: (value) => this.getPriorityText(value),
      template: 'badge',
      badgeColor: (value) => this.getPriorityBadgeColor(value)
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

  tableActions: TableAction[] = [
    {
      type: 'view',
      icon: 'fa-eye',
      label: 'Ver detalles',
      color: 'btn-outline-primary'
    },
    {
      type: 'start',
      icon: 'fa-play',
      label: 'Iniciar',
      color: 'btn-outline-warning'
    },
    {
      type: 'complete',
      icon: 'fa-check',
      label: 'Completar',
      color: 'btn-outline-success',
      confirmation: true
    }
  ];

  constructor(private api: PolimarketService) {}

  ngOnInit() {
    this.cargarVendedores();
    this.cargarTareas();
  }

  /**
   * Carga la lista de vendedores desde API
   */
  cargarVendedores() {
    this.api.getVendedores().subscribe({
      next: (data) => {
        this.vendedores = data || [];
      },
      error: (error) => {
        console.error('Error cargando vendedores:', error);
        this.vendedores = [];
      }
    });
  }

  /**
   * Obtiene el nombre del vendedor por ID
   */
  getVendedorName(vendedorId: number): string {
    const vendedor = this.vendedores.find(v => v.id === vendedorId);
    return vendedor?.name || `Vendedor #${vendedorId}`;
  }

  /** Abre modal para crear una nueva tarea con SweetAlert2 */
  abrirModalNuevaTarea() {
    const hoy = new Date();
    const yyyy = hoy.getFullYear();
    const mm = String(hoy.getMonth() + 1).padStart(2, '0');
    const dd = String(hoy.getDate()).padStart(2, '0');

    this.formTarea = {
      sellerId: null,
      title: '',
      description: '',
      type: 'VENTA',
      priority: 'MEDIA',
      dueDate: `${yyyy}-${mm}-${dd}`
    };

    // Cargar vendedores desde API
    this.loadingVendedores = true;
    this.api.getVendedores().subscribe({
      next: (v) => {
        this.vendedores = v || [];
        this.formTarea.sellerId = this.vendedores[0]?.id || null;
        this.loadingVendedores = false;

        // Mostrar modal SweetAlert2 después de cargar vendedores
        this.mostrarModalSweetAlert2();
      },
      error: () => {
        this.vendedores = [];
        this.formTarea.sellerId = null;
        this.loadingVendedores = false;
        Swal.fire('Error', 'No se pudieron cargar los vendedores', 'error');
      }
    });
  }

  /** Muestra el modal SweetAlert2 para crear tarea */
  private mostrarModalSweetAlert2() {
    const vendedorOptions = this.vendedores.reduce((acc, v) => {
      acc[v.id] = v.name || `Vendedor #${v.id}`;
      return acc;
    }, {} as { [key: string]: string });

    Swal.fire({
      title: 'Crear Nueva Tarea',
      html: `
        <div class="text-start">
          <div class="mb-3">
            <label class="form-label">Vendedor <span class="text-danger">*</span></label>
            <select id="swal-sellerId" class="form-select">
              <option value="">Seleccione un vendedor</option>
              ${this.vendedores.map(v => `<option value="${v.id}">${v.name || `Vendedor #${v.id}`}</option>`).join('')}
            </select>
          </div>
          <div class="mb-3">
            <label class="form-label">Tipo <span class="text-danger">*</span></label>
            <select id="swal-type" class="form-select">
              <option value="VENTA">Venta</option>
              <option value="ENTREGA">Entrega</option>
              <option value="LLAMADA">Llamada</option>
              <option value="SEGUIMIENTO">Seguimiento</option>
              <option value="DEMO">Demo</option>
              <option value="REUNION">Reunión</option>
            </select>
          </div>
          <div class="mb-3">
            <label class="form-label">Título <span class="text-danger">*</span></label>
            <input type="text" id="swal-title" class="form-control" placeholder="Ej: Llamar al cliente">
          </div>
          <div class="mb-3">
            <label class="form-label">Descripción</label>
            <textarea id="swal-description" class="form-control" rows="3" placeholder="Detalles de la tarea"></textarea>
          </div>
          <div class="row g-2">
            <div class="col-6">
              <label class="form-label">Prioridad <span class="text-danger">*</span></label>
              <select id="swal-priority" class="form-select">
                <option value="ALTA">Alta</option>
                <option value="MEDIA" selected>Media</option>
                <option value="BAJA">Baja</option>
              </select>
            </div>
            <div class="col-6">
              <label class="form-label">Vencimiento <span class="text-danger">*</span></label>
              <input type="date" id="swal-dueDate" class="form-control">
            </div>
          </div>
        </div>
      `,
      icon: 'info',
      showCancelButton: true,
      confirmButtonText: 'Crear Tarea',
      cancelButtonText: 'Cancelar',
      customClass: {
        container: 'swal-container-dark',
        popup: 'swal-popup-dark',
        htmlContainer: 'swal-html-dark'
      },
      didOpen: () => {
        // Establecer valores por defecto
        const sellerId = document.getElementById('swal-sellerId') as HTMLSelectElement;
        const type = document.getElementById('swal-type') as HTMLSelectElement;
        const priority = document.getElementById('swal-priority') as HTMLSelectElement;
        const dueDate = document.getElementById('swal-dueDate') as HTMLInputElement;

        if (sellerId && this.formTarea.sellerId) {
          sellerId.value = this.formTarea.sellerId;
        }
        if (type) type.value = this.formTarea.type;
        if (priority) priority.value = this.formTarea.priority;
        if (dueDate) dueDate.value = this.formTarea.dueDate;
      }
    }).then((result) => {
      if (result.isConfirmed) {
        const sellerId = (document.getElementById('swal-sellerId') as HTMLSelectElement).value;
        const title = (document.getElementById('swal-title') as HTMLInputElement).value;
        const type = (document.getElementById('swal-type') as HTMLSelectElement).value;
        const description = (document.getElementById('swal-description') as HTMLTextAreaElement).value;
        const priority = (document.getElementById('swal-priority') as HTMLSelectElement).value;
        const dueDate = (document.getElementById('swal-dueDate') as HTMLInputElement).value;

        // Validar campos obligatorios
        if (!sellerId || !title || !type || !priority || !dueDate) {
          Swal.fire('Error', 'Por favor completa todos los campos obligatorios', 'error');
          return;
        }

        // Crear tarea
        const payload = {
          sellerId: parseInt(sellerId),
          title: title.trim(),
          description: description.trim(),
          type,
          priority,
          dueDate: new Date(dueDate + 'T23:59:59').toISOString()
        };

        this.crearNuevaTarea(payload);
      }
    });
  }

  /**
   * Crea una nueva tarea llamando la API
   */
  crearNuevaTarea(payload: any) {
    this.api.crearTarea(payload).subscribe({
      next: () => {
        Swal.fire('Éxito', 'Tarea creada correctamente', 'success');
        this.cargarTareas();
      },
      error: (error) => {
        console.error('Error:', error);
        Swal.fire('Error', error?.error?.message || error?.message || 'No se pudo crear la tarea', 'error');
      }
    });
  }

  /**
   * Carga TODAS las tareas
   */
  cargarTareas() {
    this.loading = true;
    this.api.getTodas().subscribe({
      next: (data) => {
        this.tareasOriginales = data;
        this.tareas = data;
        this.loading = false;
      },
      error: (error) => {
        console.error('Error cargando tareas:', error);
        this.loading = false;
      }
    });
  }

  /**
   * Filtra tareas por estado
   */
  filtrarPorEstado(status: string) {
    this.filterStatus = status;
    if (status === '') {
      this.tareas = this.tareasOriginales;
    } else {
      this.tareas = this.tareasOriginales.filter(t => t.status === status);
    }
  }

  /**
   * Mapea el tipo de tarea a texto legible
   */
  getTipoText(type: string): string {
    const tipoMap: { [key: string]: string } = {
      'VENTA': 'Venta',
      'ENTREGA': 'Entrega',
      'LLAMADA': 'Llamada',
      'SEGUIMIENTO': 'Seguimiento',
      'DEMO': 'Demostración',
      'REUNION': 'Reunión'
    };
    return tipoMap[type] || type;
  }

  /**
   * Retorna color del badge por tipo
   */
  getTipoBadgeColor(type: string): string {
    const colorMap: { [key: string]: string } = {
      'VENTA': 'badge-success',
      'ENTREGA': 'badge-info',
      'LLAMADA': 'badge-primary',
      'SEGUIMIENTO': 'badge-secondary',
      'DEMO': 'badge-warning',
      'REUNION': 'badge-danger'
    };
    return colorMap[type] || 'badge-secondary';
  }

  /**
   * Mapea el estado de la tarea a texto legible
   */
  getStatusText(status: string): string {
    const statusMap: { [key: string]: string } = {
      'PENDIENTE': 'Pendiente',
      'EN_PROGRESO': 'En Progreso',
      'COMPLETADA': 'Completada',
      'CANCELADA': 'Cancelada',
      'ATRASADA': 'Atrasada'
    };
    return statusMap[status] || status;
  }

  /**
   * Retorna color del badge según el estado
   */
  getStatusBadgeColor(status: string): string {
    const colorMap: { [key: string]: string } = {
      'PENDIENTE': 'badge-warning',
      'EN_PROGRESO': 'badge-info',
      'COMPLETADA': 'badge-success',
      'CANCELADA': 'badge-danger',
      'ATRASADA': 'badge-danger'
    };
    return colorMap[status] || 'badge-secondary';
  }

  /**
   * Mapea la prioridad a texto legible
   */
  getPriorityText(priority: string): string {
    const priorityMap: { [key: string]: string } = {
      'ALTA': 'Alta',
      'MEDIA': 'Media',
      'BAJA': 'Baja'
    };
    return priorityMap[priority] || priority;
  }

  /**
   * Retorna color del badge por prioridad
   */
  getPriorityBadgeColor(priority: string): string {
    const colorMap: { [key: string]: string } = {
      'ALTA': 'badge-danger',
      'MEDIA': 'badge-warning',
      'BAJA': 'badge-success'
    };
    return colorMap[priority] || 'badge-secondary';
  }

  /**
   * Maneja las acciones del tabla
   */
  onTableAction(event: { action: TableAction; row: any; rowIndex: number }) {
    const { action, row } = event;

    if (action.type === 'view') {
      this.abrirDetalles(row);
    } else if (action.type === 'start') {
      this.iniciarTarea(row.id);
    } else if (action.type === 'complete') {
      this.abrirConfirmarCompletar(row.id);
    }
  }

  /** Abre modal de detalles de tarea con SweetAlert2 */
  abrirDetalles(tarea: any) {
    this.selectedTarea = tarea;

    Swal.fire({
      title: `Detalles de Tarea #${tarea.id}`,
      html: `
        <div class="text-start">
          <div class="mb-3">
            <h6 class="mb-2 text-primary">${tarea.title}</h6>
            <small class="text-secondary">Asignada a Vendedor #${tarea.sellerId}</small>
          </div>
          <div class="row g-3 mt-2">
            <div class="col-4">
              <strong class="d-block text-secondary" style="font-size: 0.85rem;">Tipo</strong>
              <span>${this.getTipoText(tarea.type)}</span>
            </div>
            <div class="col-4">
              <strong class="d-block text-secondary" style="font-size: 0.85rem;">Estado</strong>
              <span>${this.getStatusText(tarea.status)}</span>
            </div>
            <div class="col-4">
              <strong class="d-block text-secondary" style="font-size: 0.85rem;">Prioridad</strong>
              <span>${this.getPriorityText(tarea.priority)}</span>
            </div>
            <div class="col-6">
              <strong class="d-block text-secondary" style="font-size: 0.85rem;">Vencimiento</strong>
              <span>${this.formatDate(tarea.dueDate)}</span>
            </div>
            ${tarea.completionDate ? `
            <div class="col-6">
              <strong class="d-block text-secondary" style="font-size: 0.85rem;">Completada</strong>
              <span>${this.formatDate(tarea.completionDate)}</span>
            </div>
            ` : ''}
            <div class="col-12">
              <strong class="d-block text-secondary mb-2" style="font-size: 0.85rem;">Descripción</strong>
              <p class="mb-0">${tarea.description || 'Sin descripción'}</p>
            </div>
          </div>
        </div>
      `,
      icon: 'info',
      confirmButtonText: 'Cerrar',
      customClass: {
        container: 'swal-container-dark',
        popup: 'swal-popup-dark',
        htmlContainer: 'swal-html-dark'
      }
    });
  }

  /** Formatea fecha para mostrar en detalles */
  private formatDate(dateString: string): string {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('es-CO', { year: 'numeric', month: '2-digit', day: '2-digit' });
    } catch {
      return dateString;
    }
  }

  /**
   * Inicia una tarea
   */
  private iniciarTarea(taskId: number) {
    this.api.iniciarTarea(taskId).subscribe({
      next: () => { Swal.fire('Éxito', 'Tarea iniciada', 'success'); this.cargarTareas(); },
      error: (error) => { console.error('Error:', error); Swal.fire('Error', error?.message || 'No se pudo iniciar la tarea', 'error'); }
    });
  }

  /**
   * Marca una tarea como completada
   */
  private completarTarea(taskId: number) {
    this.api.completarTarea(taskId).subscribe({
      next: () => { Swal.fire('Éxito', 'Tarea completada', 'success'); this.cerrarConfirmarCompletar(); this.cargarTareas(); },
      error: (error) => { console.error('Error:', error); Swal.fire('Error', error?.message || 'No se pudo completar la tarea', 'error'); }
    });
  }

  abrirConfirmarCompletar(taskId: number) { this.tareaCompletarId = taskId; this.isConfirmCompleteOpen = true; }
  cerrarConfirmarCompletar() { this.isConfirmCompleteOpen = false; this.tareaCompletarId = null; }
  confirmarCompletar() { if (this.tareaCompletarId) this.completarTarea(this.tareaCompletarId); }
}
