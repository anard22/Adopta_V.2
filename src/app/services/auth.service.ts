import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { User, LoginCredentials, AuthResponse } from '../models/user.model';
import { Preferences } from '@capacitor/preferences';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly AUTH_KEY = 'auth_user';
  private readonly TOKEN_KEY = 'auth_token';
  
  // Credenciales válidas (en producción esto vendría de un backend)
  private readonly VALID_EMAIL = 'usuario@dominio.cl';
  private readonly VALID_PASSWORD = '123456';

  private currentUserSubject: BehaviorSubject<User | null>;
  public currentUser: Observable<User | null>;

  constructor() {
    this.currentUserSubject = new BehaviorSubject<User | null>(null);
    this.currentUser = this.currentUserSubject.asObservable();
    this.loadStoredUser();
  }

  
  public get currentUserValue(): User | null {
    return this.currentUserSubject.value;
  }

  
  public isAuthenticated(): boolean {
    return this.currentUserSubject.value?.isAuthenticated ?? false;
  }

  
  private async loadStoredUser(): Promise<void> {
    try {
      const { value } = await Preferences.get({ key: this.AUTH_KEY });
      if (value) {
        const user: User = JSON.parse(value);
        this.currentUserSubject.next(user);
      }
    } catch (error) {
      console.error('Error loading stored user:', error);
    }
  }

  
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    try {
      
      if (!credentials.email || !credentials.password) {
        return {
          success: false,
          message: 'Por favor, ingrese correo y contraseña'
        };
      }

      
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(credentials.email)) {
        return {
          success: false,
          message: 'Por favor, ingrese un correo válido'
        };
      }

      
      if (credentials.email === this.VALID_EMAIL && 
          credentials.password === this.VALID_PASSWORD) {
        
        
        const token = this.generateToken();
        
        
        const user: User = {
          id: '1',
          email: credentials.email,
          name: 'Usuario Demo',
          token: token,
          isAuthenticated: true
        };

        
        await Preferences.set({
          key: this.AUTH_KEY,
          value: JSON.stringify(user)
        });

        await Preferences.set({
          key: this.TOKEN_KEY,
          value: token
        });

        
        this.currentUserSubject.next(user);

        return {
          success: true,
          message: 'Inicio de sesión exitoso',
          user: user,
          token: token
        };
      } else {
        return {
          success: false,
          message: 'Correo o contraseña incorrectos'
        };
      }
    } catch (error) {
      console.error('Error during login:', error);
      return {
        success: false,
        message: 'Error al iniciar sesión. Intente nuevamente.'
      };
    }
  }

  
  async logout(): Promise<void> {
    try {
     
      await Preferences.remove({ key: this.AUTH_KEY });
      await Preferences.remove({ key: this.TOKEN_KEY });

      
      this.currentUserSubject.next(null);
    } catch (error) {
      console.error('Error during logout:', error);
    }
  }

  
  async getToken(): Promise<string | null> {
    try {
      const { value } = await Preferences.get({ key: this.TOKEN_KEY });
      return value;
    } catch (error) {
      console.error('Error getting token:', error);
      return null;
    }
  }

  
  private generateToken(): string {
    const timestamp = new Date().getTime();
    const random = Math.random().toString(36).substring(2);
    return `token_${timestamp}_${random}`;
  }

  
  async isTokenValid(): Promise<boolean> {
    const token = await this.getToken();
    return token !== null && token !== '';
  }

  
  async updateUser(user: User): Promise<void> {
    try {
      await Preferences.set({
        key: this.AUTH_KEY,
        value: JSON.stringify(user)
      });
      this.currentUserSubject.next(user);
    } catch (error) {
      console.error('Error updating user:', error);
    }
  }
}
