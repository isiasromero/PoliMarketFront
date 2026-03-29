import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { PolimarketService } from '../../services/polimarket.service';

@Component({
  selector: 'app-tarea-create-dialog',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatProgressSpinnerModule,
  ],
  template: `
    <h2 mat-dialog-title>Crear Nueva Tarea</h2>
    <div mat-dialog-content>
      <div *ngIf="loading" style="display:flex;align-items:center;justify-content:center;padding:1rem;">
        <mat-spinner diameter="32"></mat-spinner>
      </div>
      <form *ngIf="!loading" style="display:block;">
        <mat-form-field appearance="outline" style="width:100%;margin-bottom:12px;">
          <mat-label>Vendedor</mat-label>
          <mat-select [(ngModel)]="model.sellerId" name="sellerId">
            <mat-option *ngFor="let v of vendedores" [value]="v.id">{{ v.name || ('Vendedor #' + v.id) }}</mat-option>
          </mat-select>
        </mat-form-field>

        <div style="display:flex; gap:12px; flex-wrap:wrap;">
          <mat-form-field appearance="outline" style="flex:1 1 240px; min-width:220px;">
            <mat-label>Tipo</mat-label>
            <mat-select [(ngModel)]="model.type" name="type">
              <mat-option value="VENTA">Venta</mat-option>
              <mat-option value="ENTREGA">Entrega</mat-option>
              <mat-option value="LLAMADA">Llamada</mat-option>
              <mat-option value="SEGUIMIENTO">Seguimiento</mat-option>
              <mat-option value="DEMO">Demo</mat-option>
              <mat-option value="REUNION">Reunión</mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline" style="flex:1 1 240px; min-width:220px;">
            <mat-label>Prioridad</mat-label>
            <mat-select [(ngModel)]="model.priority" name="priority">
              <mat-option value="ALTA">Alta</mat-option>
              <mat-option value="MEDIA">Media</mat-option>
              <mat-option value="BAJA">Baja</mat-option>
            </mat-select>
          </mat-form-field>
        </div>

        <mat-form-field appearance="outline" style="width:100%;margin-bottom:12px;">
          <mat-label>Título</mat-label>
          <input matInput [(ngModel)]="model.title" name="title" placeholder="Ej: Llamar al cliente">
        </mat-form-field>

        <mat-form-field appearance="outline" style="width:100%;margin-bottom:12px;">
          <mat-label>Descripción</mat-label>
          <textarea matInput rows="3" [(ngModel)]="model.description" name="description" placeholder="Detalles de la tarea"></textarea>
        </mat-form-field>

        <mat-form-field appearance="outline" style="width:100%;">
          <mat-label>Vencimiento</mat-label>
          <input matInput type="date" [(ngModel)]="model.dueDate" name="dueDate">
        </mat-form-field>
      </form>
    </div>
    <div mat-dialog-actions align="end">
      <button mat-button (click)="close()">Cancelar</button>
      <button mat-flat-button color="primary" (click)="save()" [disabled]="loading || !isValid()">Crear</button>
    </div>
  `,
})
export class TareaCreateDialogComponent {
  vendedores: any[] = [];
  loading = true;
  model = {
    sellerId: null as number | null,
    title: '',
    description: '',
    type: 'VENTA',
    priority: 'MEDIA',
    dueDate: ''
  };

  constructor(
    private api: PolimarketService,
    private ref: MatDialogRef<TareaCreateDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { sellerId?: number },
  ) {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    this.model.dueDate = `${yyyy}-${mm}-${dd}`;
    this.loadVendedores();
  }

  private loadVendedores() {
    this.loading = true;
    this.api.getVendedores().subscribe({
      next: (v) => {
        this.vendedores = v || [];
        const found = this.vendedores.find((x: any) => x.id === this.data?.sellerId);
        this.model.sellerId = found ? found.id : (this.vendedores[0]?.id || null);
        this.loading = false;
      },
      error: () => {
        this.vendedores = [];
        this.model.sellerId = null;
        this.loading = false;
      }
    });
  }

  isValid(): boolean {
    return !!(this.model.sellerId && this.model.title && this.model.type && this.model.priority && this.model.dueDate);
  }

  save() {
    if (!this.isValid()) return;
    const dueDateIso = new Date(this.model.dueDate + 'T23:59:59').toISOString();
    this.ref.close({
      sellerId: this.model.sellerId!,
      title: this.model.title.trim(),
      description: this.model.description?.trim(),
      type: this.model.type,
      priority: this.model.priority,
      dueDate: dueDateIso,
    });
  }

  close() { this.ref.close(null); }
}

