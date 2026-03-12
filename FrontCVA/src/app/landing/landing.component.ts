import { Component, AfterViewInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-landing',
  templateUrl: './landing.component.html',
  styleUrls: ['./landing.component.scss']
})
export class LandingComponent implements AfterViewInit, OnDestroy {

  private observer: IntersectionObserver | null = null;

  constructor(private router: Router) {}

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
    const nav = document.getElementById('topnav');
    if (nav) {
      nav.style.boxShadow = window.scrollY > 60
        ? '0 4px 30px rgba(0,0,0,.6)'
        : 'none';
    }
  };

  navigateToLogin(): void {
    this.router.navigate(['/auth/login']);
  }

  navigateToDashboard(): void {
    this.router.navigate(['/pages/dashboard']);
  }

  ngOnDestroy(): void {
    if (this.observer) {
      this.observer.disconnect();
    }
    window.removeEventListener('scroll', this.onScroll);
  }
}
