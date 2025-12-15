import { Component, OnInit } from '@angular/core';
import { Pet } from '../../models/pet.model';
import { DataService } from '../../services/data.service';
import { AlertController, ToastController } from '@ionic/angular';

@Component({
  selector: 'app-gatitos',
  templateUrl: './gatitos.page.html',
  styleUrls: ['./gatitos.page.scss'],
  standalone: false
})
export class GatitosPage implements OnInit {
  cats: Pet[] = [];
  filteredCats: Pet[] = [];
  searchTerm: string = '';

  constructor(
    private dataService: DataService,
    private alertController: AlertController,
    private toastController: ToastController
  ) { }

  ngOnInit() {
    this.loadCats();
  }

  ionViewWillEnter() {
    
    this.updatePetStates();
  }

  loadCats() {
    this.cats = [
      {
        id: 101,
        name: 'Michi',
        age: '1 año',
        breed: 'Blanco y Negro',
        description: 'Gatito adorable y juguetón, le encanta explorar y recibir caricias.',
        image: 'assets/Imagenes/adorable-gatito-blanco-y-negro-con-pared-monocromatica-detras-de-ella.jpg'
      },
      {
        id: 102,
        name: 'Pelusa',
        age: '2 años',
        breed: 'Gato Doméstico',
        description: 'Gata hermosa y cariñosa, perfecta para compañía. Muy tranquila y amorosa.',
        image: 'assets/Imagenes/cerca-de-hermoso-gato.jpg'
      },
      {
        id: 103,
        name: 'Simba',
        age: '3 años',
        breed: 'Gato Doméstico',
        description: 'Gato elegante y sociable, le gusta estar cerca de las personas.',
        image: 'assets/Imagenes/retrato-de-adorable-gato-domestico.jpg'
      },
      {
        id: 104,
        name: 'Nala',
        age: '1 año',
        breed: 'Raza Pura',
        description: 'Gatita de pura raza, muy inteligente y curiosa. Le encanta jugar.',
        image: 'assets/Imagenes/retrato-de-un-hermoso-minino-de-pura-raza-con-pelo-corto-y-collar-naranja-en-el-cuello-sentado-en-el-suelo-reaccionando-al-flash-de-la-camara-y-asustado-mirando-la-luz-interior.jpg'
      }
    ];

    this.updatePetStates();
    this.filteredCats = [...this.cats];
  }

  updatePetStates() {
    this.cats.forEach(cat => {
      cat.isFavorite = this.dataService.isFavorite(cat.id);
      cat.isAdopted = this.dataService.isAdopted(cat.id);
    });
    this.filteredCats = [...this.cats];
  }

  toggleFavorite(cat: Pet) {
    if (cat.isFavorite) {
      this.dataService.removeFromFavorites(cat.id);
      cat.isFavorite = false;
      this.showToast('Removido de favoritos');
    } else {
      this.dataService.addToFavorites(cat.id);
      cat.isFavorite = true;
      this.showToast('Agregado a favoritos ❤️');
    }
  }

  async adoptCat(cat: Pet) {
    if (cat.isAdopted) {
      this.showToast('Este gatito ya fue adoptado');
      return;
    }

    const alert = await this.alertController.create({
      header: '¿Adoptar a ' + cat.name + '?',
      message: '¿Estás seguro de que quieres adoptar a este adorable gatito?',
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel'
        },
        {
          text: 'Adoptar',
          handler: () => {
            this.dataService.markAsAdopted(cat.id);
            cat.isAdopted = true;
            this.showToast('¡Felicidades! Has adoptado a ' + cat.name + ' 🎉');
          }
        }
      ]
    });

    await alert.present();
  }

  filterCats(event: any) {
    const searchTerm = event.target.value.toLowerCase();
    
    if (!searchTerm) {
      this.filteredCats = [...this.cats];
      return;
    }

    this.filteredCats = this.cats.filter(cat => {
      return cat.name.toLowerCase().includes(searchTerm) ||
             cat.breed.toLowerCase().includes(searchTerm) ||
             cat.description.toLowerCase().includes(searchTerm);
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

  handleRefresh(event: any) {
    setTimeout(() => {
      this.updatePetStates();
      event.target.complete();
    }, 1000);
  }
}
