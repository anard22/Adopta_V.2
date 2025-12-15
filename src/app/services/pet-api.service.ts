import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError, of } from 'rxjs';
import { catchError, map, timeout } from 'rxjs/operators';
import { Pet } from '../models/pet.model';

@Injectable({
  providedIn: 'root'
})
export class PetApiService {
  
  private readonly API_URL = 'https://jsonplaceholder.typicode.com/posts';
  private readonly TIMEOUT_MS = 10000; 

  constructor(private http: HttpClient) { }

 
  private getHeaders(): HttpHeaders {
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    });
  }

  
  private handleError(error: HttpErrorResponse): Observable<never> {
    let errorMessage = 'Error desconocido';
    
    if (error.error instanceof ErrorEvent) {
      
      errorMessage = `Error: ${error.error.message}`;
    } else {
      
      errorMessage = `Código de error: ${error.status}\nMensaje: ${error.message}`;
    }
    
    console.error('Error en API:', errorMessage);
    return throwError(() => new Error(errorMessage));
  }

  
  getPets(): Observable<Pet[]> {
    return this.http.get<any[]>(this.API_URL, { headers: this.getHeaders() })
      .pipe(
        timeout(this.TIMEOUT_MS),
        map(posts => {
          
          return posts.slice(0, 10).map((post, index) => ({
            id: post.id,
            name: `Mascota ${post.id}`,
            age: `${Math.floor(Math.random() * 5) + 1} años`,
            breed: index % 2 === 0 ? 'Perro' : 'Gato',
            description: post.body.substring(0, 100),
            image: `assets/Imagenes/adorable-beagle-cachorro-solo-retrato.jpg`,
            isFavorite: false,
            isAdopted: false
          }));
        }),
        catchError(this.handleError)
      );
  }

  
  getPetById(id: number): Observable<Pet> {
    return this.http.get<any>(`${this.API_URL}/${id}`, { headers: this.getHeaders() })
      .pipe(
        timeout(this.TIMEOUT_MS),
        map(post => ({
          id: post.id,
          name: `Mascota ${post.id}`,
          age: `${Math.floor(Math.random() * 5) + 1} años`,
          breed: 'Raza Mixta',
          description: post.body,
          image: `assets/Imagenes/adorable-beagle-cachorro-solo-retrato.jpg`,
          isFavorite: false,
          isAdopted: false
        })),
        catchError(this.handleError)
      );
  }

  
  createPet(pet: Partial<Pet>): Observable<Pet> {
    const body = {
      title: pet.name,
      body: pet.description,
      userId: 1
    };

    return this.http.post<any>(this.API_URL, body, { headers: this.getHeaders() })
      .pipe(
        timeout(this.TIMEOUT_MS),
        map(response => ({
          id: response.id,
          name: pet.name || 'Nueva Mascota',
          age: pet.age || '1 año',
          breed: pet.breed || 'Desconocida',
          description: pet.description || '',
          image: pet.image || 'assets/Imagenes/adorable-beagle-cachorro-solo-retrato.jpg',
          isFavorite: false,
          isAdopted: false
        })),
        catchError(this.handleError)
      );
  }

  
  updatePet(id: number, pet: Partial<Pet>): Observable<Pet> {
    const body = {
      id: id,
      title: pet.name,
      body: pet.description,
      userId: 1
    };

    return this.http.put<any>(`${this.API_URL}/${id}`, body, { headers: this.getHeaders() })
      .pipe(
        timeout(this.TIMEOUT_MS),
        map(response => ({
          id: response.id,
          name: pet.name || 'Mascota Actualizada',
          age: pet.age || '1 año',
          breed: pet.breed || 'Desconocida',
          description: pet.description || '',
          image: pet.image || 'assets/Imagenes/adorable-beagle-cachorro-solo-retrato.jpg',
          isFavorite: pet.isFavorite || false,
          isAdopted: pet.isAdopted || false
        })),
        catchError(this.handleError)
      );
  }

  
  deletePet(id: number): Observable<boolean> {
    return this.http.delete(`${this.API_URL}/${id}`, { headers: this.getHeaders() })
      .pipe(
        timeout(this.TIMEOUT_MS),
        map(() => true),
        catchError(error => {
          console.error('Error al eliminar mascota:', error);
          return of(false);
        })
      );
  }

 
  searchPets(searchTerm: string): Observable<Pet[]> {
    return this.getPets().pipe(
      map(pets => pets.filter(pet => 
        pet.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        pet.breed.toLowerCase().includes(searchTerm.toLowerCase()) ||
        pet.description.toLowerCase().includes(searchTerm.toLowerCase())
      ))
    );
  }

  
  getPetsByType(type: 'dog' | 'cat'): Observable<Pet[]> {
    return this.getPets().pipe(
      map(pets => pets.filter(pet => 
        type === 'dog' ? pet.breed.toLowerCase().includes('perro') : 
        pet.breed.toLowerCase().includes('gato')
      ))
    );
  }
}
