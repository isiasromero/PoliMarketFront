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
  loading = false;
  sellerId = 1;

  // ========== CONFIGURACIÓN DataTable ==========
  tableColumns: TableColumn[] = [
    {
      key: 'id',
      label: 'ID',
      width: '80px',
      sortable: true,
      formatter: (value) => `#${value}`
    },
    {
      key: 'sellerId',
      label: 'Vendedor',
      width: '120px',
      sortable: true,
      formatter: (value) => `Vendedor #${value}`
    },
    {
      key: 'system',
      label: 'Sistema',
      width: '150px',
      sortable: true,
      template: 'badge',
      badgeColor: () => 'badge-secondary'
    },
    {
      key: 'authorizationDate',
      label: 'Fecha',
      width: '130px',
      sortable: true,
      template: 'date'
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
      type: 'revoke',
      icon: 'fa-ban',
      label: 'Revocar',
      color: 'btn-outline-danger',
      confirmation: true
    }
  ];

  constructor(private api: PolimarketService) {}

  ngOnInit() {
    this.cargarAutorizaciones();
  }

  /**
   * Carga las autorizaciones del vendedor
   */
  cargarAutorizaciones() {
    this.loading = true;
    this.api.getAutorizacionesVendedor(this.sellerId).subscribe({
      next: (data) => {
        this.autorizaciones = data;
        this.loading = false;
      },
      error: (error) => {
        console.error('Error:', error);
        this.loading = false;
      }
    });
  }

  /**
   * Filtra autorizaciones por vendedor
   */
  filtrarAutorizaciones() {
    this.cargarAutorizaciones();
  }

  /**
   * Recarga todas las autorizaciones (limpia el filtro)
   */
  recargarAutorizaciones() {
    this.cargarAutorizaciones();
  }

  /**
   * Limpia los filtros y carga todas las autorizaciones
   */
  limpiarFiltros() {
    this.sellerId = 1;
    this.cargarAutorizaciones();
  }

  /**
   * Abre formulario para crear nueva autorización
   */
  abrirFormularioNuevaAutorizacion() {
    Swal.fire({
      title: 'En Desarrollo',
      text: 'La funcionalidad de crear nueva autorización está en desarrollo',
      icon: 'info',
      confirmButtonText: 'Aceptar'
    });
    // TODO: Implementar modal/formulario para crear autorización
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
   * Maneja las acciones del tabla (ver, revocar)
   */
  onTableAction(event: { action: TableAction; row: any; rowIndex: number }) {
    const { action, row } = event;

    if (action.type === 'revoke') {
      this.revocarAutorizacion(row.id);
    } else if (action.type === 'view') {
      this.verDetalles(row);
    }
  }

  /**
   * Revoca una autorización
   */
  private revocarAutorizacion(authId: number) {
    this.api.revocarAutorizacion(authId).subscribe({
      next: () => {
        Swal.fire({
          title: 'Éxito',
          text: 'Autorización revocada exitosamente',
          icon: 'success',
          confirmButtonText: 'Aceptar'
        });
        this.cargarAutorizaciones();
      },
      error: (error) => {
        console.error('Error al revocar:', error);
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
   * Muestra los detalles de una autorización
   */
  private verDetalles(auth: any) {
    Swal.fire({
      title: 'Detalles de Autorización',
      html: `
        <div style="text-align: left;">
          <p><strong>ID:</strong> #${auth.id}</p>
          <p><strong>Vendedor:</strong> #${auth.sellerId}</p>
          <p><strong>Sistema:</strong> ${auth.system}</p>
          <p><strong>Estado:</strong> ${this.getStatusText(auth.status)}</p>
          <p><strong>Fecha:</strong> ${new Date(auth.authorizationDate).toLocaleDateString('es-CO')}</p>
        </div>
      `,
      icon: 'info',
      confirmButtonText: 'Cerrar'
    });
  }
}
