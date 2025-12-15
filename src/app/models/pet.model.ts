export interface Pet {
  id: number;
  name: string;
  age: string;
  breed: string;
  description: string;
  image: string;
  isFavorite?: boolean;
  isAdopted?: boolean;
}
