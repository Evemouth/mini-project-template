import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';

/**
 * Composant Logo PromptPack
 * 
 * Affichage du logo avec deux versions :
 * - full: Logo complet avec texte "PP" et cube stylisé
 * - icon: Icône seule (cube pour sidebar réduite)
 * 
 * Design : Cube stylisé avec dégradé indigo→cyan et étincelles animées
 * 
 * Logo SVG :
 * - Forme de cube 3D avec contours
 * - Dégradé indigo (#6366f1) vers cyan (#06b6d4)
 * - "PP" pour PromptPack
 * - Étincelles animées
 */
@Component({
  selector: 'app-logo',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (size() === 'icon') {
      <div class="logo logo-icon" aria-label="PromptPack">
        <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="logoGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#6366f1"/>
              <stop offset="100%" stop-color="#06b6d4"/>
            </linearGradient>
          </defs>
          <g>
            <path d="M12 16L24 8L36 16V32L24 40L12 32V16Z" fill="url(#logoGradient)" stroke="#1e293b" stroke-width="2"/>
            <path d="M24 8L24 40" stroke="#1e293b" stroke-width="2"/>
            <path d="M12 16L36 16" stroke="#1e293b" stroke-width="2"/>
            <path d="M12 32L36 32" stroke="#1e293b" stroke-width="2"/>
          </g>
          <circle class="sparkle" cx="16" cy="12" r="2" fill="#ffffff" opacity="0.8"/>
          <circle class="sparkle" cx="32" cy="20" r="1.5" fill="#ffffff" opacity="0.8"/>
          <circle class="sparkle" cx="24" cy="32" r="2" fill="#ffffff" opacity="0.8"/>
        </svg>
      </div>
    } @else {
      <div class="logo logo-full" aria-label="PromptPack">
        <svg viewBox="0 0 160 40" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="logoGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#6366f1"/>
              <stop offset="100%" stop-color="#06b6d4"/>
            </linearGradient>
          </defs>
          <g transform="translate(5, 5)">
            <path d="M0 15L15 5L30 15L45 5L60 15L45 25L30 15L15 25Z" fill="url(#logoGradient)" stroke="#1e293b" stroke-width="1.5"/>
            <path d="M15 5L30 15L45 5" stroke="#1e293b" stroke-width="1.5"/>
            <path d="M15 25L30 15L45 25" stroke="#1e293b" stroke-width="1.5"/>
          </g>
          <text x="70" y="28" font-family="Inter, sans-serif" font-size="24" font-weight="700" fill="#0f172a" text-anchor="middle">PP</text>
          <circle class="sparkle" cx="20" cy="10" r="1.5" fill="#6366f1" opacity="0.8"/>
          <circle class="sparkle" cx="40" cy="18" r="1.2" fill="#06b6d4" opacity="0.8"/>
          <circle class="sparkle" cx="50" cy="30" r="1.5" fill="#6366f1" opacity="0.8"/>
        </svg>
      </div>
    }
  `,
  styles: [`
    .logo {
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    
    .logo-icon svg {
      width: 40px;
      height: 40px;
    }
    
    .logo-full svg {
      width: 160px;
      height: 40px;
    }
    
    /* Animation des étincelles */
    .sparkle {
      animation: sparkle 2s ease-in-out infinite;
    }
    
    .sparkle:nth-of-type(2) {
      animation-delay: 0.3s;
    }
    
    .sparkle:nth-of-type(3) {
      animation-delay: 0.6s;
    }
    
    @keyframes sparkle {
      0%, 100% {
        opacity: 0.7;
        transform: scale(1);
      }
      50% {
        opacity: 1;
        transform: scale(1.2);
      }
    }
    
    /* Responsive */
    @media (max-width: 768px) {
      .logo-full svg {
        width: 140px;
        height: 35px;
      }
    }
  `],
  host: {
    'class': 'block',
  }
})
export class LogoComponent {
  size = input<'full' | 'icon'>('full');
}
