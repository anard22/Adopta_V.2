import { Injectable } from '@angular/core';
import { CapacitorSQLite, SQLiteConnection, SQLiteDBConnection } from '@capacitor-community/sqlite';
import { Preferences } from '@capacitor/preferences';
import { Pet } from '../models/pet.model';

@Injectable({
  providedIn: 'root'
})
export class DatabaseService {
  private sqlite: SQLiteConnection;
  private db: SQLiteDBConnection | null = null;
  private readonly DB_NAME = 'adopta_app.db';
  private readonly DB_VERSION = 1;
  private isInitialized = false;

  constructor() {
    this.sqlite = new SQLiteConnection(CapacitorSQLite);
  }


  async initializeDatabase(): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    try {
      
      this.db = await this.sqlite.createConnection(
        this.DB_NAME,
        false,
        'no-encryption',
        this.DB_VERSION,
        false
      );

      await this.db.open();

      await this.createTables();

      this.isInitialized = true;
      console.log('Base de datos inicializada correctamente');
    } catch (error) {
      console.error('Error al inicializar la base de datos:', error);
      throw error;
    }
  }

  
  private async createTables(): Promise<void> {
    if (!this.db) {
      throw new Error('Base de datos no inicializada');
    }

    const sqlStatements = `
      -- Tabla de mascotas
      CREATE TABLE IF NOT EXISTS pets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        age TEXT NOT NULL,
        breed TEXT NOT NULL,
        description TEXT,
        image TEXT,
        type TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      -- Tabla de favoritos
      CREATE TABLE IF NOT EXISTS favorites (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        pet_id INTEGER NOT NULL,
        user_id TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(pet_id, user_id)
      );

      -- Tabla de adopciones
      CREATE TABLE IF NOT EXISTS adoptions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        pet_id INTEGER NOT NULL,
        user_id TEXT NOT NULL,
        adoption_date DATETIME DEFAULT CURRENT_TIMESTAMP,
        status TEXT DEFAULT 'pending',
        notes TEXT,
        UNIQUE(pet_id, user_id)
      );

      -- Tabla de sincronización
      CREATE TABLE IF NOT EXISTS sync_queue (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        table_name TEXT NOT NULL,
        record_id INTEGER NOT NULL,
        operation TEXT NOT NULL,
        data TEXT,
        synced INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      -- Índices para mejorar el rendimiento
      CREATE INDEX IF NOT EXISTS idx_pets_type ON pets(type);
      CREATE INDEX IF NOT EXISTS idx_favorites_pet_id ON favorites(pet_id);
      CREATE INDEX IF NOT EXISTS idx_adoptions_pet_id ON adoptions(pet_id);
      CREATE INDEX IF NOT EXISTS idx_sync_queue_synced ON sync_queue(synced);
    `;

    await this.db.execute(sqlStatements);
  }

 
  async savePet(pet: Pet): Promise<number> {
    if (!this.db) {
      await this.initializeDatabase();
    }

    const sql = `
      INSERT INTO pets (name, age, breed, description, image, type)
      VALUES (?, ?, ?, ?, ?, ?)
    `;

    const values = [
      pet.name,
      pet.age,
      pet.breed,
      pet.description || '',
      pet.image || '',
      pet.breed.toLowerCase().includes('perro') ? 'dog' : 'cat'
    ];

    const result = await this.db!.run(sql, values);
    
   
    await this.addToSyncQueue('pets', result.changes?.lastId || 0, 'INSERT', JSON.stringify(pet));
    
    return result.changes?.lastId || 0;
  }

  
  async getAllPets(): Promise<Pet[]> {
    if (!this.db) {
      await this.initializeDatabase();
    }

    const sql = 'SELECT * FROM pets ORDER BY created_at DESC';
    const result = await this.db!.query(sql);

    return result.values?.map(row => ({
      id: row.id,
      name: row.name,
      age: row.age,
      breed: row.breed,
      description: row.description,
      image: row.image,
      isFavorite: false,
      isAdopted: false
    })) || [];
  }

 
  async getPetById(id: number): Promise<Pet | null> {
    if (!this.db) {
      await this.initializeDatabase();
    }

    const sql = 'SELECT * FROM pets WHERE id = ?';
    const result = await this.db!.query(sql, [id]);

    if (result.values && result.values.length > 0) {
      const row = result.values[0];
      return {
        id: row.id,
        name: row.name,
        age: row.age,
        breed: row.breed,
        description: row.description,
        image: row.image,
        isFavorite: false,
        isAdopted: false
      };
    }

    return null;
  }


  async updatePet(id: number, pet: Partial<Pet>): Promise<boolean> {
    if (!this.db) {
      await this.initializeDatabase();
    }

    const sql = `
      UPDATE pets 
      SET name = ?, age = ?, breed = ?, description = ?, image = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `;

    const values = [
      pet.name,
      pet.age,
      pet.breed,
      pet.description,
      pet.image,
      id
    ];

    const result = await this.db!.run(sql, values);
    
    
    await this.addToSyncQueue('pets', id, 'UPDATE', JSON.stringify(pet));
    
    return (result.changes?.changes || 0) > 0;
  }

 
  async deletePet(id: number): Promise<boolean> {
    if (!this.db) {
      await this.initializeDatabase();
    }

    const sql = 'DELETE FROM pets WHERE id = ?';
    const result = await this.db!.run(sql, [id]);
    
    
    await this.addToSyncQueue('pets', id, 'DELETE', null);
    
    return (result.changes?.changes || 0) > 0;
  }

  
  async addToFavorites(petId: number, userId: string): Promise<boolean> {
    if (!this.db) {
      await this.initializeDatabase();
    }

    const sql = 'INSERT OR IGNORE INTO favorites (pet_id, user_id) VALUES (?, ?)';
    const result = await this.db!.run(sql, [petId, userId]);
    
    return (result.changes?.changes || 0) > 0;
  }

  
  async removeFromFavorites(petId: number, userId: string): Promise<boolean> {
    if (!this.db) {
      await this.initializeDatabase();
    }

    const sql = 'DELETE FROM favorites WHERE pet_id = ? AND user_id = ?';
    const result = await this.db!.run(sql, [petId, userId]);
    
    return (result.changes?.changes || 0) > 0;
  }

  
  async getFavorites(userId: string): Promise<number[]> {
    if (!this.db) {
      await this.initializeDatabase();
    }

    const sql = 'SELECT pet_id FROM favorites WHERE user_id = ?';
    const result = await this.db!.query(sql, [userId]);

    return result.values?.map(row => row.pet_id) || [];
  }

  
  async markAsAdopted(petId: number, userId: string, notes?: string): Promise<boolean> {
    if (!this.db) {
      await this.initializeDatabase();
    }

    const sql = `
      INSERT OR REPLACE INTO adoptions (pet_id, user_id, notes, status)
      VALUES (?, ?, ?, 'completed')
    `;
    
    const result = await this.db!.run(sql, [petId, userId, notes || '']);
    
    return (result.changes?.changes || 0) > 0;
  }

  
  async getAdoptions(userId: string): Promise<number[]> {
    if (!this.db) {
      await this.initializeDatabase();
    }

    const sql = 'SELECT pet_id FROM adoptions WHERE user_id = ? AND status = "completed"';
    const result = await this.db!.query(sql, [userId]);

    return result.values?.map(row => row.pet_id) || [];
  }


  private async addToSyncQueue(
    tableName: string, 
    recordId: number, 
    operation: string, 
    data: string | null
  ): Promise<void> {
    if (!this.db) return;

    const sql = `
      INSERT INTO sync_queue (table_name, record_id, operation, data)
      VALUES (?, ?, ?, ?)
    `;

    await this.db.run(sql, [tableName, recordId, operation, data]);
  }

 
  async getPendingSync(): Promise<any[]> {
    if (!this.db) {
      await this.initializeDatabase();
    }

    const sql = 'SELECT * FROM sync_queue WHERE synced = 0 ORDER BY created_at ASC';
    const result = await this.db!.query(sql);

    return result.values || [];
  }

 
  async markAsSynced(syncId: number): Promise<boolean> {
    if (!this.db) {
      await this.initializeDatabase();
    }

    const sql = 'UPDATE sync_queue SET synced = 1 WHERE id = ?';
    const result = await this.db!.run(sql, [syncId]);
    
    return (result.changes?.changes || 0) > 0;
  }

  
  async clearDatabase(): Promise<void> {
    if (!this.db) {
      await this.initializeDatabase();
    }

    const sql = `
      DELETE FROM pets;
      DELETE FROM favorites;
      DELETE FROM adoptions;
      DELETE FROM sync_queue;
    `;

    await this.db!.execute(sql);
  }

 
  async closeDatabase(): Promise<void> {
    if (this.db) {
      await this.db.close();
      this.db = null;
      this.isInitialized = false;
    }
  }
}
