export interface GeoLocation {
  latitude: number;
  longitude: number;
  accuracy?: number;
  altitude?: number;
  altitudeAccuracy?: number;
  heading?: number;
  speed?: number;
  timestamp?: number;
}

export interface Veterinarian {
  id: number;
  name: string;
  address: string;
  phone: string;
  email?: string;
  specialties: string[];
  location: GeoLocation;
  distance?: number;
  image?: string;
}

export interface Event {
  id: number;
  title: string;
  description: string;
  date: string;
  time: string;
  location: GeoLocation;
  address: string;
  distance?: number;
  image?: string;
  attendees?: number;
}
