import { Component, inject, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Footer } from './footer/footer';
import { Header } from './header/header';
import { Sidebar } from './sidebar/sidebar';
import { TelemetryService } from '../services/telemetry.service';

@Component({
  selector: 'app-layout',
  imports: [RouterOutlet, Header, Sidebar, Footer],
  templateUrl: './layout.html',
  styleUrl: './layout.css',
})
export class Layout implements OnInit {
  readonly telemetry = inject(TelemetryService);
  ngOnInit(): void { void this.recargar(); }
  async recargar(): Promise<void> { try { await this.telemetry.cargar(); } catch { /* La vista presenta el error. */ } }
}
