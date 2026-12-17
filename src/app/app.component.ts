import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormArray, FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { GuestCheckInService } from './guest-check-in.service';
import { GuestTenantRequest } from './guest-check-in.models';

@Component({
  selector: 'guest-root',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly checkInService = inject(GuestCheckInService);
  private countdownTimer: number | null = null;

  accessId = '';
  departmentToken = '';
  accessWord = '';
  expiresAt: number | null = null;
  secondsRemaining: number | null = null;
  view: 'welcome' | 'code' | 'form' | 'sent' | 'expired' = 'welcome';
  errorMessage = '';
  isValidating = false;
  isSubmitting = false;

  readonly guestForm = this.fb.group({
    tenants: this.fb.array([this.createTenantForm()])
  });

  ngOnInit(): void {
    const url = new URL(window.location.href);
    this.accessId = url.searchParams.get('access') || '';
    this.departmentToken = url.searchParams.get('department') || '';
    if (this.accessId || this.departmentToken) this.view = 'code';
  }

  ngOnDestroy(): void {
    this.stopCountdown();
  }

  get tenants(): FormArray {
    return this.guestForm.controls.tenants;
  }

  get formattedTimeRemaining(): string {
    if (this.secondsRemaining === null) return '';
    const minutes = Math.floor(this.secondsRemaining / 60);
    const seconds = this.secondsRemaining % 60;
    return `${minutes}:${String(seconds).padStart(2, '0')}`;
  }

  start(): void {
    this.errorMessage = '';
    if (!this.accessId && !this.departmentToken) {
      this.errorMessage = 'El enlace o QR no es válido. Pedile al propietario que te comparta el acceso nuevamente.';
      return;
    }
    this.view = 'code';
  }

  validateCode(): void {
    const word = this.accessWord.trim().toLocaleLowerCase('es');
    if (!word || this.isValidating) return;

    this.errorMessage = '';
    this.isValidating = true;
    this.checkInService.validateCode(this.getCodeRequest(word)).subscribe({
      next: response => {
        this.isValidating = false;
        this.expiresAt = response.expiresAt ? new Date(response.expiresAt).getTime() : null;
        this.view = 'form';
        this.startCountdown();
      },
      error: error => {
        this.isValidating = false;
        this.errorMessage = this.getPublicError(error, 'La palabra no es correcta o el acceso no está disponible. Revisá la palabra e intentá nuevamente.');
      }
    });
  }

  addTenant(): void {
    if (this.tenants.length < 20) this.tenants.push(this.createTenantForm());
  }

  removeTenant(index: number): void {
    if (this.tenants.length > 1) this.tenants.removeAt(index);
  }

  submitGuests(): void {
    if (this.isSubmitting || this.view !== 'form') return;
    if (this.guestForm.invalid) {
      this.guestForm.markAllAsTouched();
      return;
    }
    if (this.isExpired()) {
      this.expireAccess();
      return;
    }

    const tenants: GuestTenantRequest[] = this.tenants.controls.map(control => {
      const tenant = control.getRawValue() as Record<string, string | null>;
      return {
        documentNumber: String(tenant['documentNumber'] || '').trim(),
        firstName: String(tenant['firstName'] || '').trim(),
        lastName: String(tenant['lastName'] || '').trim(),
        email: String(tenant['email'] || '').trim() || undefined,
        phoneNumber: String(tenant['phoneNumber'] || '').trim(),
        dateOfBirth: tenant['dateOfBirth'] || undefined
      };
    });

    this.errorMessage = '';
    this.isSubmitting = true;
    this.checkInService.submitGuests({
      ...this.getCodeRequest(this.accessWord.trim().toLocaleLowerCase('es')),
      tenants
    }).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.stopCountdown();
        this.guestForm.reset();
        this.view = 'sent';
      },
      error: error => {
        this.isSubmitting = false;
        if (this.isExpiredError(error)) {
          this.expireAccess();
          return;
        }
        this.errorMessage = this.getPublicError(error, 'No se pudieron enviar los datos. Revisá tu conexión e intentá nuevamente.');
      }
    });
  }

  private createTenantForm() {
    return this.fb.group({
      documentNumber: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(20)]],
      firstName: ['', [Validators.required, Validators.maxLength(50)]],
      lastName: ['', [Validators.required, Validators.maxLength(50)]],
      email: ['', [Validators.email, Validators.maxLength(100)]],
      phoneNumber: ['', [Validators.required, Validators.maxLength(30)]],
      dateOfBirth: ['']
    });
  }

  private getCodeRequest(word: string) {
    return this.departmentToken
      ? { departmentToken: this.departmentToken, word }
      : { accessId: this.accessId, word };
  }

  private startCountdown(): void {
    if (this.expiresAt === null) return;
    this.updateCountdown();
    this.countdownTimer = window.setInterval(() => this.updateCountdown(), 1000);
  }

  private updateCountdown(): void {
    if (this.expiresAt === null) return;
    this.secondsRemaining = Math.max(0, Math.ceil((this.expiresAt - Date.now()) / 1000));
    if (this.secondsRemaining === 0) this.expireAccess();
  }

  private isExpired(): boolean {
    return this.expiresAt !== null && Date.now() >= this.expiresAt;
  }

  private expireAccess(): void {
    this.stopCountdown();
    this.expiresAt = 0;
    this.secondsRemaining = 0;
    this.view = 'expired';
    this.guestForm.reset();
  }

  private stopCountdown(): void {
    if (this.countdownTimer !== null) {
      window.clearInterval(this.countdownTimer);
      this.countdownTimer = null;
    }
  }

  private isExpiredError(error: unknown): boolean {
    return error instanceof HttpErrorResponse && (error.status === 401 || error.status === 410);
  }

  private getPublicError(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse && error.status === 0) {
      return 'No se pudo conectar con Nido Sereno. Revisá tu conexión e intentá nuevamente.';
    }
    if (error instanceof HttpErrorResponse && error.status === 429) {
      return 'La palabra no es correcta o el acceso no está disponible. Revisá la palabra e intentá nuevamente.';
    }
    return fallback;
  }
}