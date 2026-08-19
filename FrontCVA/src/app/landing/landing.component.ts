import { Component, AfterViewInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { NbDialogService } from '@nebular/theme';
import { AuthService } from '../@core/services/technical/auth.service';
import { LandingDocDialogComponent } from './landing-doc-dialog.component';

@Component({
  selector: 'app-landing',
  templateUrl: './landing.component.html',
  styleUrls: ['./landing.component.scss']
})
export class LandingComponent implements AfterViewInit, OnDestroy {

  private observer: IntersectionObserver | null = null;
  isScrolled = false;

  constructor(
    private router: Router,
    private authService: AuthService,
    private dialogService: NbDialogService
  ) {}

  ngAfterViewInit(): void {
    // Scroll reveal animation
    this.observer = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('revealed');
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });

    document.querySelectorAll('.rv').forEach(el => this.observer!.observe(el));

    // Nav shadow on scroll
    window.addEventListener('scroll', this.onScroll);
  }

  onScroll = (): void => {
    this.isScrolled = window.scrollY > 50;
  };

  navigateToLogin(): void {
    this.router.navigate(['/auth/login']);
  }

  navigateToDashboard(): void {
    if (this.authService.isAuthenticated()) {
      this.router.navigate(['/pages/dashboard']);
    } else {
      this.router.navigate(['/auth/login']);
    }
  }

  scrollTo(id: string, event: Event): void {
    event.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  openDocumentation(): void {
    this.dialogService.open(LandingDocDialogComponent, {
      closeOnEsc: true,
      closeOnBackdropClick: true,
    });
  }

  ngOnDestroy(): void {
    if (this.observer) {
      this.observer.disconnect();
    }
    window.removeEventListener('scroll', this.onScroll);
  }
}
