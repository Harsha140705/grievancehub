import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  MapPin, 
  Navigation, 
  Search, 
  Clock, 
  Users, 
  AlertTriangle,
  CheckCircle,
  Loader
} from 'lucide-react';
import { locationService, LocationData } from '../../services/locationService';
import { chatbotService } from '../../services/chatbotService';
import toast from 'react-hot-toast';

interface LocationFeaturesProps {
  onLocationSelect?: (location: LocationData) => void;
}

const LocationFeatures: React.FC<LocationFeaturesProps> = ({ onLocationSelect }) => {
  const [currentLocation, setCurrentLocation] = useState<LocationData | null>(null);
  const [nearbyComplaints, setNearbyComplaints] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<LocationData[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    detectCurrentLocation();
  }, []);

  const detectCurrentLocation = async () => {
    setIsLoading(true);
    try {
      const location = await locationService.getCurrentLocation();
      setCurrentLocation(location);
      
      // Get location-based suggestions
      const suggestions = chatbotService.getLocationBasedSuggestions(
        location.city, 
        location.state
      );
      
      toast.success(`Location detected: ${location.city || location.formattedAddress}`);
    } catch (error) {
      console.error('Location detection failed:', error);
      toast.error('Could not detect your location');
    } finally {
      setIsLoading(false);
    }
  };

  const searchLocations = async (query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const results = await locationService.searchLocation(query);
      setSearchResults(results);
    } catch (error) {
      console.error('Location search failed:', error);
      toast.error('Failed to search locations');
    } finally {
      setIsSearching(false);
    }
  };

  const handleLocationSelect = (location: LocationData) => {
    setCurrentLocation(location);
    setSearchResults([]);
    setSearchQuery('');
    
    if (onLocationSelect) {
      onLocationSelect(location);
    }
    
    toast.success(`Location selected: ${location.formattedAddress}`);
  };

  const getNearbyComplaints = () => {
    // Simulate nearby complaints based on location
    if (!currentLocation) return [];
    
    return [
      {
        id: '1',
        title: 'Pothole on Main Street',
        category: 'Roads & Infrastructure',
        distance: '0.2 km',
        status: 'in-progress'
      },
      {
        id: '2',
        title: 'Street Light Not Working',
        category: 'Electricity & Power',
        distance: '0.5 km',
        status: 'submitted'
      },
      {
        id: '3',
        title: 'Garbage Collection Issue',
        category: 'General',
        distance: '0.8 km',
        status: 'resolved'
      }
    ];
  };

  const getLocationStats = () => {
    if (!currentLocation) return null;
    
    return {
      totalComplaints: 156,
      resolvedThisMonth: 23,
      averageResolutionTime: '4.2 days',
      activeOfficers: 8
    };
  };

  return (
    <div className="space-y-6">
      {/* Current Location Display */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Current Location</h3>
          <button
            onClick={detectCurrentLocation}
            disabled={isLoading}
            className="flex items-center space-x-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors text-sm"
          >
            {isLoading ? (
              <Loader className="w-4 h-4 animate-spin" />
            ) : (
              <Navigation className="w-4 h-4" />
            )}
            <span>{isLoading ? 'Detecting...' : 'Refresh'}</span>
          </button>
        </div>

        {currentLocation ? (
          <div className="space-y-3">
            <div className="flex items-start space-x-3">
              <MapPin className="w-5 h-5 text-blue-600 mt-0.5" />
              <div>
                <p className="font-medium text-gray-900">{currentLocation.formattedAddress}</p>
                <p className="text-sm text-gray-600">
                  {currentLocation.city}, {currentLocation.state}, {currentLocation.country}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Coordinates: {currentLocation.latitude.toFixed(6)}, {currentLocation.longitude.toFixed(6)}
                </p>
              </div>
            </div>
            
            {/* Location Stats */}
            {getLocationStats() && (
              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-100">
                <div className="text-center">
                  <p className="text-2xl font-bold text-blue-600">{getLocationStats()?.totalComplaints}</p>
                  <p className="text-xs text-gray-600">Total Complaints</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-green-600">{getLocationStats()?.resolvedThisMonth}</p>
                  <p className="text-xs text-gray-600">Resolved This Month</p>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            <MapPin className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p>No location detected</p>
            <p className="text-sm">Click refresh to detect your location</p>
          </div>
        )}
      </motion.div>

      {/* Location Search */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100"
      >
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Search Location</h3>
        
        <div className="relative mb-4">
          <Search className="absolute left-3 top-3 text-gray-400 w-5 h-5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              searchLocations(e.target.value);
            }}
            placeholder="Search for a location..."
            className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
          {isSearching && (
            <Loader className="absolute right-3 top-3 w-5 h-5 animate-spin text-gray-400" />
          )}
        </div>

        {searchResults.length > 0 && (
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {searchResults.map((location, index) => (
              <button
                key={index}
                onClick={() => handleLocationSelect(location)}
                className="w-full text-left p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center space-x-3">
                  <MapPin className="w-4 h-4 text-gray-400" />
                  <div>
                    <p className="font-medium text-gray-900">{location.formattedAddress}</p>
                    <p className="text-sm text-gray-600">
                      {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}
                    </p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </motion.div>

      {/* Nearby Complaints */}
      {currentLocation && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100"
        >
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Nearby Complaints</h3>
          
          <div className="space-y-3">
            {getNearbyComplaints().map((complaint) => (
              <div key={complaint.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                <div className="flex-1">
                  <p className="font-medium text-gray-900">{complaint.title}</p>
                  <p className="text-sm text-gray-600">{complaint.category}</p>
                  <p className="text-xs text-gray-500">{complaint.distance} away</p>
                </div>
                <div className="flex items-center space-x-2">
                  {complaint.status === 'resolved' && (
                    <CheckCircle className="w-4 h-4 text-green-600" />
                  )}
                  {complaint.status === 'in-progress' && (
                    <Clock className="w-4 h-4 text-blue-600" />
                  )}
                  {complaint.status === 'submitted' && (
                    <AlertTriangle className="w-4 h-4 text-yellow-600" />
                  )}
                  <span className={`text-xs px-2 py-1 rounded-full ${
                    complaint.status === 'resolved' ? 'bg-green-100 text-green-800' :
                    complaint.status === 'in-progress' ? 'bg-blue-100 text-blue-800' :
                    'bg-yellow-100 text-yellow-800'
                  }`}>
                    {complaint.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Location-based Recommendations */}
      {currentLocation && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-2xl p-6 border border-blue-100"
        >
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Location Insights</h3>
          
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <Users className="w-5 h-5 text-blue-600" />
              <div>
                <p className="font-medium text-gray-900">Active Officers</p>
                <p className="text-sm text-gray-600">{getLocationStats()?.activeOfficers} officers in your area</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              <Clock className="w-5 h-5 text-green-600" />
              <div>
                <p className="font-medium text-gray-900">Average Resolution Time</p>
                <p className="text-sm text-gray-600">{getLocationStats()?.averageResolutionTime}</p>
              </div>
            </div>
            
            <div className="bg-blue-100 rounded-lg p-3">
              <p className="text-sm text-blue-800">
                💡 <strong>Tip:</strong> Based on your location, complaints in the "Roads & Infrastructure" 
                category typically get resolved faster in your area.
              </p>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default LocationFeatures;

