import { Injectable } from '@angular/core';
import { Camera, CameraResultType, CameraSource, Photo } from '@capacitor/camera';
import { Preferences } from '@capacitor/preferences';

export interface CapturedPhoto {
  filepath: string;
  webviewPath?: string;
  base64Data?: string;
}

@Injectable({
  providedIn: 'root'
})
export class CameraService {
  private readonly PHOTOS_KEY = 'pet_photos';

  constructor() { }

  
  async takePicture(): Promise<CapturedPhoto | null> {
    try {
      
      const permissions = await Camera.requestPermissions();
      
      if (permissions.camera === 'denied') {
        console.error('Permisos de cámara denegados');
        return null;
      }

      
      const photo = await Camera.getPhoto({
        resultType: CameraResultType.Uri,
        source: CameraSource.Camera,
        quality: 90,
        allowEditing: false,
        saveToGallery: true
      });

      return await this.processPhoto(photo);
    } catch (error) {
      console.error('Error al tomar foto:', error);
      return null;
    }
  }

  
  async selectFromGallery(): Promise<CapturedPhoto | null> {
    try {
      
      const permissions = await Camera.requestPermissions();
      
      if (permissions.photos === 'denied') {
        console.error('Permisos de galería denegados');
        return null;
      }

    
      const photo = await Camera.getPhoto({
        resultType: CameraResultType.Uri,
        source: CameraSource.Photos,
        quality: 90,
        allowEditing: true
      });

      return await this.processPhoto(photo);
    } catch (error) {
      console.error('Error al seleccionar foto:', error);
      return null;
    }
  }

  
  async capturePhoto(useCamera: boolean = true): Promise<CapturedPhoto | null> {
    if (useCamera) {
      return await this.takePicture();
    } else {
      return await this.selectFromGallery();
    }
  }

  
  private async processPhoto(photo: Photo): Promise<CapturedPhoto> {
    const capturedPhoto: CapturedPhoto = {
      filepath: photo.path || '',
      webviewPath: photo.webPath
    };

    
    if (photo.base64String) {
      capturedPhoto.base64Data = photo.base64String;
    }

    return capturedPhoto;
  }

  
  async convertToBase64(photo: Photo): Promise<string> {
    try {
      const response = await fetch(photo.webPath!);
      const blob = await response.blob();
      
      return await this.convertBlobToBase64(blob);
    } catch (error) {
      console.error('Error al convertir foto a base64:', error);
      return '';
    }
  }

  
  private convertBlobToBase64(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        resolve(reader.result as string);
      };
      reader.readAsDataURL(blob);
    });
  }

  
  async savePhoto(petId: number, photo: CapturedPhoto): Promise<void> {
    try {
      const photos = await this.getSavedPhotos();
      photos[petId] = photo;
      
      await Preferences.set({
        key: this.PHOTOS_KEY,
        value: JSON.stringify(photos)
      });
    } catch (error) {
      console.error('Error al guardar foto:', error);
    }
  }

  
  async getSavedPhotos(): Promise<{ [key: number]: CapturedPhoto }> {
    try {
      const { value } = await Preferences.get({ key: this.PHOTOS_KEY });
      return value ? JSON.parse(value) : {};
    } catch (error) {
      console.error('Error al obtener fotos guardadas:', error);
      return {};
    }
  }

  
  async getPhotoForPet(petId: number): Promise<CapturedPhoto | null> {
    const photos = await this.getSavedPhotos();
    return photos[petId] || null;
  }

  
  async deletePhoto(petId: number): Promise<void> {
    try {
      const photos = await this.getSavedPhotos();
      delete photos[petId];
      
      await Preferences.set({
        key: this.PHOTOS_KEY,
        value: JSON.stringify(photos)
      });
    } catch (error) {
      console.error('Error al eliminar foto:', error);
    }
  }
   
 
  async checkCameraPermissions(): Promise<boolean> {
    try {
      const permissions = await Camera.checkPermissions();
      return permissions.camera === 'granted';
    } catch (error) {
      console.error('Error al verificar permisos:', error);
      return false;
    }
  }

  
  async requestCameraPermissions(): Promise<boolean> {
    try {
      const permissions = await Camera.requestPermissions();
      return permissions.camera === 'granted';
    } catch (error) {
      console.error('Error al solicitar permisos:', error);
      return false;
    }
  }

  
  async clearAllPhotos(): Promise<void> {
    try {
      await Preferences.remove({ key: this.PHOTOS_KEY });
    } catch (error) {
      console.error('Error al limpiar fotos:', error);
    }
  }
}
