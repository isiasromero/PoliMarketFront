import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, RouterLink } from '@angular/router';

/**
 * Componente de navegación de PoliMarket
 * Proporciona acceso a los 5 módulos del sistema
 */
@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterModule, RouterLink],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.css'
})
export class NavbarComponent {
  /**
   * En desktop (pantallas > 992px), navbar empieza expandido.
   * En mobile (pantallas < 992px), navbar empieza colapsado.
   */
  isCollapsed = window.innerWidth < 992;

  toggleNavbar() {
    this.isCollapsed = !this.isCollapsed;
  }
}
