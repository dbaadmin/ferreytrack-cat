import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { FooterPagina } from '../layoutPagina/footer-pagina/footer-pagina';
import { MenuPagina } from '../layoutPagina/menu-pagina/menu-pagina';

@Component({
  selector: 'app-layout-pagina',
  imports: [RouterOutlet, MenuPagina, FooterPagina],
  templateUrl: './layout-pagina.html',
  styleUrl: './layout-pagina.css',
})
export class LayoutPagina {}
