import { Component, OnInit, OnDestroy } from '@angular/core';
import { Pet } from '../../models/pet.model';
import { DataService } from '../../services/data.service';
import { PetApiService } from '../../services/pet-api.service';
import { CameraService } from '../../services/camera.service';
import { AlertController, ToastController, LoadingController, ActionSheetController } from '@ionic/angular';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-perritos',
  templateUrl: './perritos.page.html',
  styleUrls: ['./perritos.page.scss'],
  standalone: false
})
export class PerritosPage implements OnInit, OnDestroy {
  dogs: Pet[] = [];
  filteredDogs: Pet[] = [];
  searchTerm: string = '';
  isLoading: boolean = false;
  useApi: boolean = false;
  
  private subscriptions: Subscription[] = [];

  constructor(
    private dataService: DataService,
    private petApiService: PetApiService,
    private cameraService: CameraService,
    private alertController: AlertController,
    private toastController: ToastController,
    private loadingController: LoadingController,
    private actionSheetController: ActionSheetController
  ) { }

  ngOnInit() {
    this.loadDogs();
    this.subscribeToDataChanges();
  }

  ngOnDestroy() {
    
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }

  
  subscribeToDataChanges() {
    const favoritesSub = this.dataService.favorites$.subscribe(() => {
      this.updatePetStates();
    });

    const adoptedSub = this.dataService.adopted$.subscribe(() => {
      this.updatePetStates();
    });

    this.subscriptions.push(favoritesSub, adoptedSub);
  }

  ionViewWillEnter() {
    this.updatePetStates();
  }

  
  async loadDogs() {
    this.isLoading = true;

    if (this.useApi) {
      await this.loadDogsFromApi();
    } else {
      this.loadDogsLocal();
    }

    this.isLoading = false;
  }

  
  async loadDogsFromApi() {
    const loading = await this.loadingController.create({
      message: 'Cargando perros desde API...',
      spinner: 'crescent'
    });
    await loading.present();

    try {
      
      this.petApiService.getPets().subscribe({
        next: (pets) => {
          
          this.dogs = pets.filter(pet => 
            pet.breed.toLowerCase().includes('perro') || 
            pet.id % 2 === 0
          );
          this.updatePetStates();
          this.filteredDogs = [...this.dogs];
          loading.dismiss();
          this.showToast('Perros cargados desde API');
        },
        error: (error) => {
          console.error('Error al cargar desde API:', error);
          loading.dismiss();
          this.showToast('Error al cargar desde API. Usando datos locales.');
          this.loadDogsLocal();
        }
      });
    } catch (error) {
      loading.dismiss();
      this.loadDogsLocal();
    }
  }

  /**
   * Carga perros desde datos locales
   */
  loadDogsLocal() {
    this.dogs = [
      {
        id: 1,
        name: 'Max',
        age: '2 años',
        breed: 'Beagle',
        description: 'Perro adorable y juguetón, perfecto para familias con niños. Le encanta correr y jugar.',
        image: 'assets/Imagenes/adorable-beagle-cachorro-solo-retrato.jpg'
      },
      {
        id: 2,
        name: 'Rocky',
        age: '3 años',
        breed: 'Raza Pura',
        description: 'Perro elegante y cariñoso, muy obediente y leal. Ideal para compañía.',
        image: 'assets/Imagenes/perro-de-raza-pura-siendo-lindo-en-un-estudio.jpg'
      },
      {
        id: 3,
        name: 'Bruno',
        age: '1 año',
        breed: 'Pug',
        description: 'Cachorro tierno y sociable, le encanta estar con personas y otros animales.',
        image: 'assets/Imagenes/perro-pug-aislado-en-un-fondo-blanco.jpg'
      },
      {
        id: 4,
        name: 'Toby',
        age: '4 años',
        breed: 'Mestizo',
        description: 'Perro gracioso y lleno de energía, siempre listo para una aventura.',
        image: 'assets/Imagenes/retrato-de-perrito-gracioso.jpg'
      },
      {
        id: 5,
        name: 'Luna',
        age: '2 años',
        breed: 'Golden Retriever',
        description: 'Perra dulce y cariñosa, excelente con niños y muy inteligente.',
        image: 'assets/Imagenes/retrato-de-perro-adorable-mirando-hacia-arriba.jpg'
      }
    ];

    this.updatePetStates();
    this.filteredDogs = [...this.dogs];
  }

  updatePetStates() {
    this.dogs.forEach(dog => {
      dog.isFavorite = this.dataService.isFavorite(dog.id);
      dog.isAdopted = this.dataService.isAdopted(dog.id);
    });
    this.filteredDogs = [...this.dogs];
  }

 
  async toggleFavorite(dog: Pet) {
    if (dog.isFavorite) {
      await this.dataService.removeFromFavorites(dog.id);
      dog.isFavorite = false;
      this.showToast('Removido de favoritos');
    } else {
      await this.dataService.addToFavorites(dog.id);
      dog.isFavorite = true;
      this.showToast('Agregado a favoritos ❤️');
    }
  }

  
  async adoptDog(dog: Pet) {
    if (dog.isAdopted) {
      this.showToast('Este perrito ya fue adoptado');
      return;
    }

    const alert = await this.alertController.create({
      header: '¿Adoptar a ' + dog.name + '?',
      message: '¿Estás seguro de que quieres adoptar a este adorable perrito?',
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel'
        },
        {
          text: 'Adoptar',
          handler: async () => {
            await this.dataService.markAsAdopted(dog.id);
            dog.isAdopted = true;
            this.showToast('¡Felicidades! Has adoptado a ' + dog.name + ' 🎉');
          }
        }
      ]
    });

    await alert.present();
  }

  filterDogs(event: any) {
    const searchTerm = event.target.value.toLowerCase();
    
    if (!searchTerm) {
      this.filteredDogs = [...this.dogs];
      return;
    }

    this.filteredDogs = this.dogs.filter(dog => {
      return dog.name.toLowerCase().includes(searchTerm) ||
             dog.breed.toLowerCase().includes(searchTerm) ||
             dog.description.toLowerCase().includes(searchTerm);
    });
  }

  async showToast(message: string) {
    const toast = await this.toastController.create({
      message: message,
      duration: 2000,
      position: 'bottom',
      color: 'success'
    });
    toast.present();
  }

  
  async takePetPhoto(dog: Pet) {
    const actionSheet = await this.actionSheetController.create({
      header: 'Seleccionar imagen',
      buttons: [
        {
          text: 'Tomar foto',
          icon: 'camera',
          handler: async () => {
            await this.capturePhoto(dog, true);
          }
        },
        {
          text: 'Seleccionar de galería',
          icon: 'images',
          handler: async () => {
            await this.capturePhoto(dog, false);
          }
        },
        {
          text: 'Cancelar',
          icon: 'close',
          role: 'cancel'
        }
      ]
    });

    await actionSheet.present();
  }

  
  async capturePhoto(dog: Pet, useCamera: boolean) {
    const loading = await this.loadingController.create({
      message: 'Procesando imagen...',
      spinner: 'crescent'
    });
    await loading.present();

    try {
      const photo = await this.cameraService.capturePhoto(useCamera);
      
      if (photo) {
       
        await this.cameraService.savePhoto(dog.id, photo);
        
      
        dog.image = photo.webviewPath || dog.image;
        
        this.showToast('Foto actualizada correctamente');
      } else {
        this.showToast('No se pudo capturar la foto');
      }
    } catch (error) {
      console.error('Error al capturar foto:', error);
      this.showToast('Error al capturar foto');
    } finally {
      await loading.dismiss();
    }
  }

 
  async toggleDataSource() {
    this.useApi = !this.useApi;
    await this.loadDogs();
    
    const source = this.useApi ? 'API' : 'datos locales';
    this.showToast(`Usando ${source}`);
  }

 
  async handleRefresh(event: any) {
    await this.dataService.refreshCache();
    await this.loadDogs();
    event.target.complete();
    this.showToast('Datos actualizados');
  }

 
  async createNewDog() {
    const alert = await this.alertController.create({
      header: 'Nuevo Perro',
      inputs: [
        {
          name: 'name',
          type: 'text',
          placeholder: 'Nombre'
        },
        {
          name: 'age',
          type: 'text',
          placeholder: 'Edad (ej: 2 años)'
        },
        {
          name: 'breed',
          type: 'text',
          placeholder: 'Raza'
        },
        {
          name: 'description',
          type: 'textarea',
          placeholder: 'Descripción'
        }
      ],
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel'
        },
        {
          text: 'Crear',
          handler: async (data) => {
            if (data.name && data.age && data.breed) {
              await this.createPet(data);
            } else {
              this.showToast('Por favor complete todos los campos');
              return false;
            }
            return true;
          }
        }
      ]
    });

    await alert.present();
  }

 
  async createPet(petData: any) {
    const loading = await this.loadingController.create({
      message: 'Creando perro...',
      spinner: 'crescent'
    });
    await loading.present();

    this.petApiService.createPet(petData).subscribe({
      next: (newPet) => {
        this.dogs.unshift(newPet);
        this.filteredDogs = [...this.dogs];
        loading.dismiss();
        this.showToast('Perro creado exitosamente');
      },
      error: (error) => {
        console.error('Error al crear perro:', error);
        loading.dismiss();
        this.showToast('Error al crear perro');
      }
    });
  }
}
