import { Component, AfterViewInit } from '@angular/core';
import { AlertController, AnimationController, LoadingController } from '@ionic/angular';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: 'login.page.html',
  styleUrls: ['login.page.scss'],
  standalone: false,
})
export class LoginPage implements AfterViewInit {
  correo: string = '';
  clave: string = '';

  constructor(
    private alertController: AlertController,
    private router: Router,
    private animationCtrl: AnimationController,
    private authService: AuthService,
    private loadingController: LoadingController
  ) {}

  ngAfterViewInit() {
    
    this.animateCards();
    
  
    this.animateLoginButton();
  }

  animateCards() {
    const cards = document.querySelectorAll('ion-card');
    
    cards.forEach((card, index) => {
      const animation = this.animationCtrl
        .create()
        .addElement(card)
        .duration(800)
        .delay(index * 150)
        .fromTo('opacity', '0', '1')
        .fromTo('transform', 'translateY(50px)', 'translateY(0px)');
      
      animation.play();
    });
  }

  animateLoginButton() {
    const button = document.querySelector('#loginButton');
    
    if (button) {
      const pulseAnimation = this.animationCtrl
        .create()
        .addElement(button)
        .duration(1500)
        .iterations(Infinity)
        .keyframes([
          { offset: 0, transform: 'scale(1)', boxShadow: '0 0 0 0 rgba(var(--ion-color-primary-rgb), 0.7)' },
          { offset: 0.5, transform: 'scale(1.05)', boxShadow: '0 0 0 10px rgba(var(--ion-color-primary-rgb), 0)' },
          { offset: 1, transform: 'scale(1)', boxShadow: '0 0 0 0 rgba(var(--ion-color-primary-rgb), 0)' }
        ]);
      
      pulseAnimation.play();
    }
  }

  async ingresar() {
    
    const loading = await this.loadingController.create({
      message: 'Iniciando sesión...',
      spinner: 'crescent'
    });
    await loading.present();

    try {
      
      const response = await this.authService.login({
        email: this.correo,
        password: this.clave
      });

      
      await loading.dismiss();

      if (response.success) {
        
        await this.mostrarAlerta('Éxito', response.message, true);
        
        this.router.navigate(['/adopciones']);
      } else {
        
        await this.mostrarAlerta('Error', response.message);
      }
    } catch (error) {
      await loading.dismiss();
      await this.mostrarAlerta('Error', 'Error al iniciar sesión. Intente nuevamente.');
      console.error('Error en login:', error);
    }
  }

  async mostrarAlerta(titulo: string, mensaje: string, esExito: boolean = false) {
    const alert = await this.alertController.create({
      header: titulo,
      message: mensaje,
      buttons: ['OK']
    });

    await alert.present();

    if (esExito) {
      
      this.correo = '';
      this.clave = '';
    }
  }
}
