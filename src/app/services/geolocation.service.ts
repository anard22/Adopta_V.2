import { Injectable } from '@angular/core';
import { Geolocation, Position, PositionOptions } from '@capacitor/geolocation';
import { GeoLocation, Veterinarian, Event } from '../models/location.model';

@Injectable({
  providedIn: 'root'
})
export class GeolocationService {
  private currentPosition: GeoLocation | null = null;
  private watchId: string | null = null;

  constructor() { }

  
  async getCurrentPosition(): Promise<GeoLocation | null> {
    try {
      
      const hasPermission = await this.checkPermissions();
      if (!hasPermission) {
        const granted = await this.requestPermissions();
        if (!granted) {
          console.error('Permisos de geolocalización denegados');
          return null;
        }
      }

      
      const options: PositionOptions = {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      };

      
      const position: Position = await Geolocation.getCurrentPosition(options);

      this.currentPosition = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
        altitude: position.coords.altitude || undefined,
        altitudeAccuracy: position.coords.altitudeAccuracy || undefined,
        heading: position.coords.heading || undefined,
        speed: position.coords.speed || undefined,
        timestamp: position.timestamp
      };

      return this.currentPosition;
    } catch (error) {
      console.error('Error al obtener posición:', error);
      return null;
    }
  }

  
  async watchPosition(callback: (position: GeoLocation) => void): Promise<string | null> {
    try {
      const hasPermission = await this.checkPermissions();
      if (!hasPermission) {
        const granted = await this.requestPermissions();
        if (!granted) {
          return null;
        }
      }

      const options: PositionOptions = {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      };

      this.watchId = await Geolocation.watchPosition(options, (position, err) => {
        if (err) {
          console.error('Error en watchPosition:', err);
          return;
        }

        if (position) {
          const geoLocation: GeoLocation = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            altitude: position.coords.altitude || undefined,
            altitudeAccuracy: position.coords.altitudeAccuracy || undefined,
            heading: position.coords.heading || undefined,
            speed: position.coords.speed || undefined,
            timestamp: position.timestamp
          };

          this.currentPosition = geoLocation;
          callback(geoLocation);
        }
      });

      return this.watchId;
    } catch (error) {
      console.error('Error al iniciar watchPosition:', error);
      return null;
    }
  }

  
  async clearWatch(): Promise<void> {
    if (this.watchId) {
      await Geolocation.clearWatch({ id: this.watchId });
      this.watchId = null;
    }
  }

 
  async checkPermissions(): Promise<boolean> {
    try {
      const permissions = await Geolocation.checkPermissions();
      return permissions.location === 'granted';
    } catch (error) {
      console.error('Error al verificar permisos:', error);
      return false;
    }
  }

  
  async requestPermissions(): Promise<boolean> {
    try {
      const permissions = await Geolocation.requestPermissions();
      return permissions.location === 'granted';
    } catch (error) {
      console.error('Error al solicitar permisos:', error);
      return false;
    }
  }

  
  calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; 
    const dLat = this.toRadians(lat2 - lat1);
    const dLon = this.toRadians(lon2 - lon1);
    
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRadians(lat1)) * Math.cos(this.toRadians(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;
    
    return Math.round(distance * 100) / 100; 
  }

  
  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  
  async getDistanceFromCurrent(latitude: number, longitude: number): Promise<number | null> {
    if (!this.currentPosition) {
      await this.getCurrentPosition();
    }

    if (!this.currentPosition) {
      return null;
    }

    return this.calculateDistance(
      this.currentPosition.latitude,
      this.currentPosition.longitude,
      latitude,
      longitude
    );
  }

  
  async sortVeterinariansByDistance(veterinarians: Veterinarian[]): Promise<Veterinarian[]> {
    const position = await this.getCurrentPosition();
    
    if (!position) {
      return veterinarians;
    }

    const vetsWithDistance = veterinarians.map(vet => ({
      ...vet,
      distance: this.calculateDistance(
        position.latitude,
        position.longitude,
        vet.location.latitude,
        vet.location.longitude
      )
    }));

    
    return vetsWithDistance.sort((a, b) => (a.distance || 0) - (b.distance || 0));
  }

 
  async sortEventsByDistance(events: Event[]): Promise<Event[]> {
    const position = await this.getCurrentPosition();
    
    if (!position) {
      return events;
    }

   
    const eventsWithDistance = events.map(event => ({
      ...event,
      distance: this.calculateDistance(
        position.latitude,
        position.longitude,
        event.location.latitude,
        event.location.longitude
      )
    }));

    
    return eventsWithDistance.sort((a, b) => (a.distance || 0) - (b.distance || 0));
  }

  
  async filterVeterinariansByRadius(veterinarians: Veterinarian[], radiusKm: number): Promise<Veterinarian[]> {
    const position = await this.getCurrentPosition();
    
    if (!position) {
      return veterinarians;
    }

    return veterinarians.filter(vet => {
      const distance = this.calculateDistance(
        position.latitude,
        position.longitude,
        vet.location.latitude,
        vet.location.longitude
      );
      return distance <= radiusKm;
    });
  }


  async filterEventsByRadius(events: Event[], radiusKm: number): Promise<Event[]> {
    const position = await this.getCurrentPosition();
    
    if (!position) {
      return events;
    }

    return events.filter(event => {
      const distance = this.calculateDistance(
        position.latitude,
        position.longitude,
        event.location.latitude,
        event.location.longitude
      );
      return distance <= radiusKm;
    });
  }

 
  getNavigationUrl(latitude: number, longitude: number): string {
    return `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;
  }

  
  async navigateTo(latitude: number, longitude: number): Promise<void> {
    const url = this.getNavigationUrl(latitude, longitude);
    window.open(url, '_system');
  }

  
  getCurrentStoredPosition(): GeoLocation | null {
    return this.currentPosition;
  }

 
  formatDistance(distanceKm: number): string {
    if (distanceKm < 1) {
      return `${Math.round(distanceKm * 1000)} m`;
    }
    return `${distanceKm.toFixed(1)} km`;
  }
}
