import { Injectable } from '@angular/core';
import { Pet } from '../models/pet.model';
import { DatabaseService } from './database.service';
import { Preferences } from '@capacitor/preferences';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class DataService {
  private readonly FAVORITES_KEY = 'favorites';
  private readonly ADOPTED_KEY = 'adopted';
  private readonly USE_SQLITE_KEY = 'use_sqlite';
  
  
  private favoritesCache: number[] = [];
  private adoptedCache: number[] = [];
  private cacheInitialized = false;

  
  private favoritesSubject = new BehaviorSubject<number[]>([]);
  private adoptedSubject = new BehaviorSubject<number[]>([]);

  public favorites$: Observable<number[]> = this.favoritesSubject.asObservable();
  public adopted$: Observable<number[]> = this.adoptedSubject.asObservable();

  constructor(private databaseService: DatabaseService) {
    this.initializeCache();
  }

 
  private async initializeCache(): Promise<void> {
    if (this.cacheInitialized) return;

    try {
      const useSQLite = await this.shouldUseSQLite();
      
      if (useSQLite) {
       
        await this.databaseService.initializeDatabase();
      }

      
      await this.loadCache();
      this.cacheInitialized = true;
    } catch (error) {
      console.error('Error al inicializar cache:', error);
    }
  }

  
  private async loadCache(): Promise<void> {
    this.favoritesCache = await this.getFavoritesFromStorage();
    this.adoptedCache = await this.getAdoptedFromStorage();
    
    this.favoritesSubject.next(this.favoritesCache);
    this.adoptedSubject.next(this.adoptedCache);
  }

  
  private async shouldUseSQLite(): Promise<boolean> {
    try {
      const { value } = await Preferences.get({ key: this.USE_SQLITE_KEY });
      return value === 'true';
    } catch {
      return false;
    }
  }

 
  private async getFavoritesFromStorage(): Promise<number[]> {
    try {
      const { value } = await Preferences.get({ key: this.FAVORITES_KEY });
      return value ? JSON.parse(value) : [];
    } catch (error) {
      console.error('Error al obtener favoritos:', error);
      return [];
    }
  }

  
  private async getAdoptedFromStorage(): Promise<number[]> {
    try {
      const { value } = await Preferences.get({ key: this.ADOPTED_KEY });
      return value ? JSON.parse(value) : [];
    } catch (error) {
      console.error('Error al obtener adoptados:', error);
      return [];
    }
  }

  
  getFavorites(): number[] {
    return this.favoritesCache;
  }

 
  async saveFavorites(favorites: number[]): Promise<void> {
    try {
      await Preferences.set({
        key: this.FAVORITES_KEY,
        value: JSON.stringify(favorites)
      });
      
      this.favoritesCache = favorites;
      this.favoritesSubject.next(favorites);
    } catch (error) {
      console.error('Error al guardar favoritos:', error);
    }
  }

 
  async addToFavorites(petId: number): Promise<void> {
    const favorites = this.getFavorites();
    if (!favorites.includes(petId)) {
      favorites.push(petId);
      await this.saveFavorites(favorites);
      
     
      const useSQLite = await this.shouldUseSQLite();
      if (useSQLite) {
        await this.databaseService.addToFavorites(petId, 'current_user');
      }
    }
  }

  
  async removeFromFavorites(petId: number): Promise<void> {
    let favorites = this.getFavorites();
    favorites = favorites.filter(id => id !== petId);
    await this.saveFavorites(favorites);
    
    
    const useSQLite = await this.shouldUseSQLite();
    if (useSQLite) {
      await this.databaseService.removeFromFavorites(petId, 'current_user');
    }
  }

 
  isFavorite(petId: number): boolean {
    return this.favoritesCache.includes(petId);
  }

  
  getAdopted(): number[] {
    return this.adoptedCache;
  }

  
  async saveAdopted(adopted: number[]): Promise<void> {
    try {
      await Preferences.set({
        key: this.ADOPTED_KEY,
        value: JSON.stringify(adopted)
      });
      
      this.adoptedCache = adopted;
      this.adoptedSubject.next(adopted);
    } catch (error) {
      console.error('Error al guardar adoptados:', error);
    }
  }

  
  async markAsAdopted(petId: number): Promise<void> {
    const adopted = this.getAdopted();
    if (!adopted.includes(petId)) {
      adopted.push(petId);
      await this.saveAdopted(adopted);
      
      
      const useSQLite = await this.shouldUseSQLite();
      if (useSQLite) {
        await this.databaseService.markAsAdopted(petId, 'current_user');
      }
    }
  }

 
  isAdopted(petId: number): boolean {
    return this.adoptedCache.includes(petId);
  }

  
  async clearAllData(): Promise<void> {
    try {
      await Preferences.remove({ key: this.FAVORITES_KEY });
      await Preferences.remove({ key: this.ADOPTED_KEY });
      
      this.favoritesCache = [];
      this.adoptedCache = [];
      
      this.favoritesSubject.next([]);
      this.adoptedSubject.next([]);
      
      
      const useSQLite = await this.shouldUseSQLite();
      if (useSQLite) {
        await this.databaseService.clearDatabase();
      }
    } catch (error) {
      console.error('Error al limpiar datos:', error);
    }
  }

  
  async enableSQLite(): Promise<void> {
    await Preferences.set({ key: this.USE_SQLITE_KEY, value: 'true' });
    await this.databaseService.initializeDatabase();
  }

  
  async disableSQLite(): Promise<void> {
    await Preferences.set({ key: this.USE_SQLITE_KEY, value: 'false' });
  }

  
  async syncData(): Promise<void> {
    const useSQLite = await this.shouldUseSQLite();
    if (!useSQLite) return;

    try {
      
      const favorites = this.getFavorites();
      for (const petId of favorites) {
        await this.databaseService.addToFavorites(petId, 'current_user');
      }

      const adopted = this.getAdopted();
      for (const petId of adopted) {
        await this.databaseService.markAsAdopted(petId, 'current_user');
      }

      console.log('Datos sincronizados correctamente');
    } catch (error) {
      console.error('Error al sincronizar datos:', error);
    }
  }

 
  async refreshCache(): Promise<void> {
    await this.loadCache();
  }
}
