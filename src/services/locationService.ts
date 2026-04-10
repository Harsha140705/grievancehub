import { Loader } from '@googlemaps/js-api-loader';
import axios from 'axios';

const GOOGLE_MAPS_API_KEY = 'AIzaSyAxW47_2mF0wypG9Vff6fxc9w_kGhs9Ka8';

export interface LocationData {
  latitude: number;
  longitude: number;
  address: string;
  formattedAddress?: string;
  city?: string;
  state?: string;
  country?: string;
}

class LocationService {
  private loader: Loader;
  private mapsLoaded = false;

  constructor() {
    this.loader = new Loader({
      apiKey: GOOGLE_MAPS_API_KEY,
      version: 'weekly',
      libraries: ['places', 'geocoding']
    });
  }

  async loadMaps(): Promise<void> {
    if (!this.mapsLoaded) {
      await this.loader.load();
      this.mapsLoaded = true;
    }
  }

  async getCurrentLocation(): Promise<LocationData> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported by this browser'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          try {
            const { latitude, longitude } = position.coords;
            const address = await this.reverseGeocode(latitude, longitude);
            
            resolve({
              latitude,
              longitude,
              address: address.formattedAddress || `${latitude}, ${longitude}`,
              formattedAddress: address.formattedAddress,
              city: address.city,
              state: address.state,
              country: address.country
            });
          } catch (error) {
            reject(error);
          }
        },
        (error) => {
          reject(new Error(`Geolocation error: ${error.message}`));
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000
        }
      );
    });
  }

  async reverseGeocode(latitude: number, longitude: number): Promise<any> {
    try {
      const response = await axios.get(
        `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${GOOGLE_MAPS_API_KEY}`
      );

      if (response.data.results && response.data.results.length > 0) {
        const result = response.data.results[0];
        const addressComponents = result.address_components;

        let city = '';
        let state = '';
        let country = '';

        for (const component of addressComponents) {
          if (component.types.includes('locality')) {
            city = component.long_name;
          } else if (component.types.includes('administrative_area_level_1')) {
            state = component.long_name;
          } else if (component.types.includes('country')) {
            country = component.long_name;
          }
        }

        return {
          formattedAddress: result.formatted_address,
          city,
          state,
          country
        };
      }

      return {
        formattedAddress: `${latitude}, ${longitude}`,
        city: '',
        state: '',
        country: ''
      };
    } catch (error) {
      console.error('Reverse geocoding error:', error);
      return {
        formattedAddress: `${latitude}, ${longitude}`,
        city: '',
        state: '',
        country: ''
      };
    }
  }

  async searchLocation(query: string): Promise<LocationData[]> {
    try {
      const response = await axios.get(
        `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(query)}&key=${GOOGLE_MAPS_API_KEY}`
      );

      if (response.data.results && response.data.results.length > 0) {
        return response.data.results.map((result: any) => {
          const location = result.geometry.location;
          return {
            latitude: location.lat,
            longitude: location.lng,
            address: result.formatted_address,
            formattedAddress: result.formatted_address
          };
        });
      }

      return [];
    } catch (error) {
      console.error('Location search error:', error);
      return [];
    }
  }

  calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Radius of the Earth in kilometers
    const dLat = this.deg2rad(lat2 - lat1);
    const dLon = this.deg2rad(lon2 - lon1);
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(this.deg2rad(lat1)) * Math.cos(this.deg2rad(lat2)) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const distance = R * c; // Distance in kilometers
    return distance;
  }

  private deg2rad(deg: number): number {
    return deg * (Math.PI/180);
  }
}

export const locationService = new LocationService();

