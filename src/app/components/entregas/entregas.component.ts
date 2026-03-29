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
  loading = false;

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
}
