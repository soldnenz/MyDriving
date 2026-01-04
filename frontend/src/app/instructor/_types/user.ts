export interface School {
  id: string;
  name: string;
}

export interface Location {
  id: string;
  name: string;
  address: string;
}

export interface Vehicle {
  id: string;
  make: string;
  model: string;
  year: number;
  plate: string;
  gearbox: 'AT' | 'MT';
}

export interface InstructorUser {
  id: string;
  name: string;
  role: 'instructor';
  avatar: string | null;
  phone: string;
  email: string;
  schools: School[];
  locations: Location[];
  vehicles: Vehicle[];
}
