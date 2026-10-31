// screens/driver/TripHistoryScreen.js
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Animated,
  Easing,
  RefreshControl,
  Alert,
  Platform,
  Modal,
  TextInput
} from 'react-native';
import { ErrorBoundary } from 'react-error-boundary';
import Icon from 'react-native-vector-icons/FontAwesome';
import AsyncStorage from '@react-native-async-storage/async-storage';
import RNFS from 'react-native-fs';
import Share from 'react-native-share';
import { captureRef } from 'react-native-view-shot';

// Error Fallback Component
function ErrorFallback({ error, resetErrorBoundary }) {
  return (
    <View style={styles.errorContainer}>
      <Icon name="exclamation-triangle" size={60} color="#FF6B6B" />
      <Text style={styles.errorTitle}>Something went wrong</Text>
      <Text style={styles.errorText}>{error.message}</Text>
      <TouchableOpacity style={styles.retryButton} onPress={resetErrorBoundary}>
        <Text style={styles.retryText}>Try Again</Text>
      </TouchableOpacity>
    </View>
  );
}

function TripHistoryScreen({ navigation }) {
  const [selectedFilter, setSelectedFilter] = useState('week');
  const [tripData, setTripData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const connectionStatus = 'connected';
  const [stats, setStats] = useState({
    today: { earnings: 0, trips: 0 },
    week: { earnings: 0, trips: 0 },
    month: { earnings: 0, trips: 0 },
    total: { earnings: 0, trips: 0 }
  });
  
  const [analytics, setAnalytics] = useState({
    averageFare: 0,
    averageRating: 0,
    peakHours: [],
    popularDestinations: [],
    weeklyTrend: [],
    monthlyGrowth: 0
  });
  
  const [filters, setFilters] = useState({
    dateRange: 'week',
    minFare: 0,
    maxFare: 10000,
    rating: 0,
    paymentMethod: 'all',
    status: 'completed'
  });
  
  const [lastSync, setLastSync] = useState(null);
  
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const viewRef = useRef();

  useEffect(() => {
    loadSavedFilters();
    fetchTripHistory().finally(() => setLoading(false));
    startAnimations();
    setupHistoryListeners();
    return () => {
      pulseAnim.stopAnimation();
      fadeAnim.stopAnimation();
      saveFilters();
    };
  }, []);

  // Filter trips when filters change
  useEffect(() => {
    if (tripData.length > 0) {
      calculateStats();
      calculateAnalytics();
    }
  }, [filters, selectedFilter, tripData]);

  const setupHistoryListeners = () => {
    // Socket listeners disabled — history is loaded from the REST API.
  };

  const loadSavedFilters = async () => {
    try {
      const savedFilters = await AsyncStorage.getItem('trip_history_filters');
      if (savedFilters) {
        setFilters(JSON.parse(savedFilters));
      }
    } catch (error) {
      console.error('Error loading saved filters:', error);
    }
  };

  const saveFilters = async () => {
    try {
      await AsyncStorage.setItem('trip_history_filters', JSON.stringify(filters));
    } catch (error) {
      console.error('Error saving filters:', error);
    }
  };

  const fetchTripHistory = async () => {
    try {
      const { apiClient } = await import('@src/services/api/client');
      const response = await apiClient.get('/rides/driver/history');
      const rawTrips = response.data.trips || [];

      const formatted = rawTrips.map(trip => {
        const tripDate = trip.date || new Date().toISOString();
        return {
          id: trip.id,
          numericId: trip.numericId,
          date: formatDateForDisplay(tripDate),
          passengerName: trip.passenger_name,
          passengerId: null,
          pickup: trip.pickup,
          destination: trip.destination,
          fare: `MWK ${trip.fare.toLocaleString()}`,
          originalFare: trip.fare,
          rating: 5,
          status: trip.status,
          paymentMethod: trip.payment_method,
          distance: `${trip.distance_km.toFixed(1)} km`,
          duration: `${trip.duration_minutes} min`,
          completedAt: tripDate,
          notes: '',
          tip: 0,
        };
      });

      setTripData(formatted);
      setLastSync(new Date().toISOString());
      console.log(`✅ Loaded ${formatted.length} real trips from DB`);
    } catch (error) {
      console.error('❌ Trip history fetch error:', error.message);
      Alert.alert('Could Not Load Trips', 'Please check your connection.');
    }
  };

  const refreshHistory = async () => {
    setRefreshing(true);
    try {
      await fetchTripHistory();
    } finally {
      setRefreshing(false);
    }
  };

  const syncHistory = () => refreshHistory();

  const startAnimations = () => {
    // Start pulse animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 1000,
          easing: Easing.ease,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          easing: Easing.ease,
          useNativeDriver: true,
        }),
      ])
    ).start();
    
    // Fade in content
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 500,
      easing: Easing.ease,
      useNativeDriver: true,
    }).start();
  };

  const formatDateForDisplay = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
      return `Today, ${date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}`;
    } else if (diffDays === 1) {
      return `Yesterday, ${date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}`;
    } else if (diffDays < 7) {
      const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      return `${days[date.getDay()]}, ${date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}`;
    } else {
      return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
    }
  };

  const calculateStats = () => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
    
    const filteredTrips = getFilteredTrips();
    
    const todayTrips = filteredTrips.filter(trip => {
      const tripDate = new Date(trip.completedAt || trip.date);
      return tripDate >= today;
    });
    
    const weekTrips = filteredTrips.filter(trip => {
      const tripDate = new Date(trip.completedAt || trip.date);
      return tripDate >= weekAgo;
    });
    
    const monthTrips = filteredTrips.filter(trip => {
      const tripDate = new Date(trip.completedAt || trip.date);
      return tripDate >= monthAgo;
    });
    
    const calculateEarnings = (trips) => {
      return trips.reduce((sum, trip) => sum + (trip.originalFare || 0) + (trip.tip || 0), 0);
    };
    
    const newStats = {
      today: {
        earnings: calculateEarnings(todayTrips),
        trips: todayTrips.length
      },
      week: {
        earnings: calculateEarnings(weekTrips),
        trips: weekTrips.length
      },
      month: {
        earnings: calculateEarnings(monthTrips),
        trips: monthTrips.length
      },
      total: {
        earnings: calculateEarnings(filteredTrips),
        trips: filteredTrips.length
      }
    };
    
    setStats(newStats);
    return newStats;
  };

  const calculateAnalytics = () => {
    const filteredTrips = getFilteredTrips();
    
    if (filteredTrips.length === 0) {
      setAnalytics({
        averageFare: 0,
        averageRating: 0,
        peakHours: [],
        popularDestinations: [],
        weeklyTrend: [],
        monthlyGrowth: 0
      });
      return;
    }
    
    // Calculate average fare
    const totalFare = filteredTrips.reduce((sum, trip) => sum + (trip.originalFare || 0), 0);
    const averageFare = Math.round(totalFare / filteredTrips.length);
    
    // Calculate average rating
    const totalRating = filteredTrips.reduce((sum, trip) => sum + (trip.rating || 0), 0);
    const averageRating = (totalRating / filteredTrips.length).toFixed(1);
    
    // Find peak hours
    const hourCounts = {};
    filteredTrips.forEach(trip => {
      const hour = new Date(trip.completedAt || trip.date).getHours();
      hourCounts[hour] = (hourCounts[hour] || 0) + 1;
    });
    
    const peakHours = Object.entries(hourCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([hour, count]) => ({ hour: `${hour}:00`, count }));
    
    // Find popular destinations
    const destinationCounts = {};
    filteredTrips.forEach(trip => {
      const dest = trip.destination;
      destinationCounts[dest] = (destinationCounts[dest] || 0) + 1;
    });
    
    const popularDestinations = Object.entries(destinationCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([destination, count]) => ({ destination, count }));
    
    // Calculate weekly trend (last 4 weeks)
    const weeklyTrend = [];
    const now = new Date();
    for (let i = 3; i >= 0; i--) {
      const weekStart = new Date(now.getTime() - i * 7 * 24 * 60 * 60 * 1000);
      weekStart.setDate(weekStart.getDate() - weekStart.getDay()); // Start of week (Sunday)
      const weekEnd = new Date(weekStart.getTime() + 6 * 24 * 60 * 60 * 1000);
      
      const weekTrips = filteredTrips.filter(trip => {
        const tripDate = new Date(trip.completedAt || trip.date);
        return tripDate >= weekStart && tripDate <= weekEnd;
      });
      
      const weekEarnings = weekTrips.reduce((sum, trip) => sum + (trip.originalFare || 0), 0);
      
      weeklyTrend.push({
        week: `Week ${i + 1}`,
        earnings: weekEarnings,
        trips: weekTrips.length
      });
    }
    
    // Calculate monthly growth
    const currentMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    
    const currentMonthTrips = filteredTrips.filter(trip => {
      const tripDate = new Date(trip.completedAt || trip.date);
      return tripDate >= currentMonth;
    });
    
    const lastMonthTrips = filteredTrips.filter(trip => {
      const tripDate = new Date(trip.completedAt || trip.date);
      return tripDate >= lastMonth && tripDate < currentMonth;
    });
    
    const currentMonthEarnings = currentMonthTrips.reduce((sum, trip) => sum + (trip.originalFare || 0), 0);
    const lastMonthEarnings = lastMonthTrips.reduce((sum, trip) => sum + (trip.originalFare || 0), 0);
    
    const monthlyGrowth = lastMonthEarnings > 0 
      ? Math.round(((currentMonthEarnings - lastMonthEarnings) / lastMonthEarnings) * 100)
      : 100;
    
    setAnalytics({
      averageFare,
      averageRating: parseFloat(averageRating),
      peakHours,
      popularDestinations,
      weeklyTrend,
      monthlyGrowth
    });
  };

  const getFilteredTrips = () => {
    let filtered = [...tripData];
    
    // Apply search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(trip =>
        trip.passengerName.toLowerCase().includes(query) ||
        trip.pickup.toLowerCase().includes(query) ||
        trip.destination.toLowerCase().includes(query) ||
        trip.id.toLowerCase().includes(query)
      );
    }
    
    // Apply fare filters
    if (filters.minFare > 0) {
      filtered = filtered.filter(trip => trip.originalFare >= filters.minFare);
    }
    
    if (filters.maxFare < 10000) {
      filtered = filtered.filter(trip => trip.originalFare <= filters.maxFare);
    }
    
    // Apply rating filter
    if (filters.rating > 0) {
      filtered = filtered.filter(trip => trip.rating >= filters.rating);
    }
    
    // Apply payment method filter
    if (filters.paymentMethod !== 'all') {
      filtered = filtered.filter(trip => trip.paymentMethod === filters.paymentMethod);
    }
    
    // Apply status filter
    if (filters.status !== 'all') {
      filtered = filtered.filter(trip => trip.status === filters.status);
    }
    
    // Apply date range filter
    const now = new Date();
    let startDate;
    
    switch(filters.dateRange) {
      case 'today':
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        break;
      case 'week':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case 'year':
        startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(0); // All time
    }
    
    filtered = filtered.filter(trip => {
      const tripDate = new Date(trip.completedAt || trip.date);
      return tripDate >= startDate;
    });
    
    return filtered;
  };

  const handleExportData = async () => {
    try {
      setExporting(true);
      
      const filteredTrips = getFilteredTrips();
      
      if (filteredTrips.length === 0) {
        Alert.alert('No Data', 'There are no trips to export with current filters');
        setExporting(false);
        return;
      }
      
      await exportToCSV(filteredTrips);
      
    } catch (error) {
      console.error('Export error:', error);
      Alert.alert('Export Failed', 'Could not export trip history: ' + error.message);
    } finally {
      setExporting(false);
    }
  };

  const exportToCSV = async (trips) => {
    try {
      // Create CSV Content
      const headers = ['Trip ID,Date,Passenger,Pickup,Destination,Fare,Tip,Total,Distance,Duration,Rating,Payment Method,Status'];
      const rows = trips.map(trip =>
        `"${trip.id}","${trip.date}","${trip.passengerName}","${trip.pickup}","${trip.destination}",${trip.originalFare},${trip.tip || 0},${(trip.originalFare || 0) + (trip.tip || 0)},"${trip.distance}","${trip.duration}",${trip.rating},"${trip.paymentMethod}","${trip.status}"`
      );

      const csvContent = [...headers, ...rows].join('\n');
      const fileName = `Kabaza_TripHistory_${new Date().toISOString().split('T')[0]}.csv`;

      // Use react-native-fs
      const fileUri = `${RNFS.DocumentDirectoryPath}/${fileName}`;

      // Write file with react-native-fs
      await RNFS.writeFile(fileUri, csvContent, 'utf8');
      console.log('CSV file saved to:', fileUri);

      // Check if file exists
      const fileExists = await RNFS.exists(fileUri);
      if (fileExists) {
        try {
          // Use react-native-share
          const shareOptions = {
            title: 'Share Trip History',
            url: `file://${fileUri}`,
            type: 'text/csv',
            subject: 'Kabaza Trip History Export',
          };

          if (Platform.OS === 'android') {
            shareOptions.message = 'Here is my trip history export';
          }

          await Share.open(shareOptions);
        } catch (shareError) {
          console.error('Share failed:', shareError);
          Alert.alert('Export Complete', `File saved to: ${fileUri}`, [{ text: 'OK' }]);
        }
      } else {
        Alert.alert('Export Failed', 'Could not save CSV file', [{ text: 'OK' }]);
      }
    } catch (error) {
      console.error('CSV export error:', error);
      Alert.alert('Export Failed', error.message, [{ text: 'OK' }]);
    }
  };

  const exportToPDF = async () => {
    try {
      // Capture view as image
      const uri = await captureRef(viewRef, {
        format: 'png',
        quality: 0.8,
      });
      
      Alert.alert(
        'PDF Export',
        'PDF export would be implemented with a PDF generation library',
        [{ text: 'OK' }]
      );
      
    } catch (error) {
      console.error('PDF export error:', error);
      throw error;
    }
  };

  const renderConnectionStatus = () => {
    const statusConfig = {
      connected: { color: '#4CAF50', text: 'Live', icon: 'wifi' },
      connecting: { color: '#FF9800', text: 'Connecting...', icon: 'refresh' },
      disconnected: { color: '#F44336', text: 'Offline', icon: 'wifi' },
      error: { color: '#FF5722', text: 'Error', icon: 'exclamation-triangle' }
    };
    
    const config = statusConfig[connectionStatus] || statusConfig.disconnected;
    
    return (
      <Animated.View 
        style={[
          styles.connectionStatus,
          { 
            backgroundColor: config.color,
            transform: [{ scale: pulseAnim }]
          }
        ]}
      >
        <Icon name={config.icon} size={12} color="#fff" />
        <Text style={styles.connectionText}>{config.text}</Text>
      </Animated.View>
    );
  };

  const renderTripItem = ({ item, index }) => (
    <Animated.View 
      style={[
        styles.tripCard,
        { opacity: fadeAnim }
      ]}
    >
      <TouchableOpacity 
        style={styles.tripCardContent}
        onPress={() => navigation.navigate('TripDetails', { trip: item })}
      >
        <View style={styles.tripHeader}>
          <View>
            <Text style={styles.tripDate}>{item.date}</Text>
            <Text style={styles.passengerName}>{item.passengerName}</Text>
          </View>
          <View style={styles.fareContainer}>
            <Text style={styles.tripFare}>{item.fare}</Text>
            {item.tip > 0 && (
              <Text style={styles.tipText}>+{item.tip} tip</Text>
            )}
          </View>
        </View>
        
        <View style={styles.routeInfo}>
          <View style={styles.routeItem}>
            <Icon name="map-marker" size={12} color="#00B894" />
            <Text style={styles.routeText} numberOfLines={1}>{item.pickup}</Text>
          </View>
          <View style={styles.routeDivider} />
          <View style={styles.routeItem}>
            <Icon name="flag" size={12} color="#FF6B6B" />
            <Text style={styles.routeText} numberOfLines={1}>{item.destination}</Text>
          </View>
        </View>

        <View style={styles.tripFooter}>
          <View style={styles.tripMeta}>
            <View style={styles.metaItem}>
              <Icon name="road" size={12} color="#666" />
              <Text style={styles.metaText}>{item.distance}</Text>
            </View>
            <View style={styles.metaItem}>
              <Icon name="clock-o" size={12} color="#666" />
              <Text style={styles.metaText}>{item.duration}</Text>
            </View>
          </View>
          
          <View style={styles.rightSection}>
            <View style={styles.ratingContainer}>
              {[...Array(5)].map((_, i) => (
                <Icon 
                  key={i} 
                  name="star" 
                  size={14} 
                  color={i < item.rating ? "#FFD700" : "#ddd"} 
                />
              ))}
              <Text style={styles.ratingText}>({item.rating}.0)</Text>
            </View>
            <View style={[
              styles.statusBadge,
              { backgroundColor: item.status === 'completed' ? '#E8F5E8' : '#FFF3E0' }
            ]}>
              <Text style={[
                styles.statusText,
                { color: item.status === 'completed' ? '#4CAF50' : '#FF9800' }
              ]}>
                {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
              </Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );

  const filteredTrips = getFilteredTrips();
  const currentStats = stats[selectedFilter];

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#00B894" />
        <Text style={styles.loadingText}>Loading trip history...</Text>
      </View>
    );
  }

  return (
    <ErrorBoundary FallbackComponent={ErrorFallback}>
      <Animated.View ref={viewRef} style={{ flex: 1, opacity: fadeAnim }}>
        <ScrollView 
          style={styles.container}
          refreshControl={
            <RefreshControl 
              refreshing={refreshing} 
              onRefresh={refreshHistory}
              colors={['#00B894']}
              tintColor="#00B894"
            />
          }
        >
          {/* Header with Connection Status */}
          <View style={styles.header}>
            <View style={styles.headerTop}>
              <Text style={styles.headerTitle}>Trip History</Text>
              {renderConnectionStatus()}
            </View>
            
            <View style={styles.headerActions}>
              <TouchableOpacity 
                style={styles.searchButton}
                onPress={() => setShowSearch(!showSearch)}
              >
                <Icon name="search" size={16} color="#666" />
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.filterButton}
                onPress={() => navigation.navigate('TripHistoryFilters', { filters, setFilters })}
              >
                <Icon name="filter" size={16} color="#666" />
                {Object.values(filters).some(filter => 
                  filter !== 'week' && filter !== 0 && filter !== 'all' && filter !== 10000
                ) && (
                  <View style={styles.filterIndicator} />
                )}
              </TouchableOpacity>
              
            </View>
          </View>

          {/* Search Bar */}
          {showSearch && (
            <View style={styles.searchContainer}>
              <Icon name="search" size={16} color="#999" style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search trips by passenger, location, or ID..."
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholderTextColor="#999"
                autoFocus
              />
              {searchQuery ? (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <Icon name="times" size={16} color="#999" />
                </TouchableOpacity>
              ) : null}
            </View>
          )}

          {/* Earnings Summary */}
          <View style={styles.summaryCard}>
            <View style={styles.summaryHeader}>
              <Text style={styles.summaryTitle}>
                Earnings ({selectedFilter.charAt(0).toUpperCase() + selectedFilter.slice(1)})
              </Text>
              {lastSync && (
                <Text style={styles.syncText}>
                  Synced: {new Date(lastSync).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                </Text>
              )}
            </View>
            
            <Text style={styles.summaryAmount}>
              MWK {currentStats.earnings.toLocaleString()}
            </Text>
            
            <View style={styles.summarySubtitle}>
              <Text style={styles.tripCount}>
                {currentStats.trips} trip{currentStats.trips !== 1 ? 's' : ''}
              </Text>
              <Text style={styles.averageFare}>
                Avg: MWK {analytics.averageFare.toLocaleString()}
              </Text>
            </View>
            
            <View style={styles.filterContainer}>
              {['today', 'week', 'month', 'total'].map((filter) => (
                <TouchableOpacity
                  key={filter}
                  style={[
                    styles.filterButtonSmall,
                    selectedFilter === filter && styles.filterButtonActive
                  ]}
                  onPress={() => setSelectedFilter(filter)}
                >
                  <Text style={[
                    styles.filterText,
                    selectedFilter === filter && styles.filterTextActive
                  ]}>
                    {filter.charAt(0).toUpperCase() + filter.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Analytics Cards */}
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            style={styles.analyticsContainer}
          >
            <View style={styles.analyticsCard}>
              <Icon name="star" size={20} color="#FFD700" />
              <Text style={styles.analyticsValue}>{analytics.averageRating}</Text>
              <Text style={styles.analyticsLabel}>Avg Rating</Text>
            </View>
            
            <View style={styles.analyticsCard}>
              <Icon name="chart-line" size={20} color="#00B894" />
              <Text style={styles.analyticsValue}>{analytics.monthlyGrowth}%</Text>
              <Text style={styles.analyticsLabel}>Growth</Text>
            </View>
            
            <View style={styles.analyticsCard}>
              <Icon name="clock-o" size={20} color="#2196F3" />
              <Text style={styles.analyticsValue}>
                {analytics.peakHours[0]?.hour || '--:--'}
              </Text>
              <Text style={styles.analyticsLabel}>Peak Hour</Text>
            </View>
            
            <View style={styles.analyticsCard}>
              <Icon name="map-marker" size={20} color="#FF6B6B" />
              <Text style={styles.analyticsValue}>
                {analytics.popularDestinations[0]?.count || 0}
              </Text>
              <Text style={styles.analyticsLabel}>Top Destination</Text>
            </View>
          </ScrollView>

          {/* Trip Count and Export */}
          <View style={styles.tripCountContainer}>
            <View>
              <Text style={styles.tripCountText}>
                {filteredTrips.length} trip{filteredTrips.length !== 1 ? 's' : ''} found
              </Text>
              {searchQuery && (
                <Text style={styles.searchQueryText}>
                  Searching: "{searchQuery}"
                </Text>
              )}
            </View>
            
            <View style={styles.exportContainer}>
              {exporting ? (
                <ActivityIndicator size="small" color="#00B894" />
              ) : (
                <TouchableOpacity 
                  style={styles.exportButton}
                  onPress={handleExportData}
                  disabled={filteredTrips.length === 0}
                >
                  <Icon name="download" size={16} color="#00B894" />
                  <Text style={styles.exportText}>Export CSV</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Trip List */}
          {filteredTrips.length > 0 ? (
            <FlatList
              data={filteredTrips}
              renderItem={renderTripItem}
              keyExtractor={(item) => item.id}
              scrollEnabled={false}
              contentContainerStyle={styles.tripList}
              initialNumToRender={10}
              maxToRenderPerBatch={20}
              windowSize={5}
            />
          ) : (
            <View style={styles.emptyState}>
              <Icon name="history" size={60} color="#ccc" />
              <Text style={styles.emptyText}>
                {searchQuery ? 'No matching trips found' : 'No trip history yet'}
              </Text>
              <Text style={styles.emptySubtext}>
                {searchQuery ? 'Try a different search term' : 'Your completed trips will appear here'}
              </Text>
              {searchQuery && (
                <TouchableOpacity 
                  style={styles.clearSearchButton}
                  onPress={() => setSearchQuery('')}
                >
                  <Text style={styles.clearSearchText}>Clear Search</Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Sync Button */}
          <TouchableOpacity 
            style={styles.syncButton}
            onPress={syncHistory}
          >
            <Icon 
              name="sync" 
              size={16} 
              color="#fff"
            />
            <Text style={styles.syncButtonText}>
              Sync Now
            </Text>
          </TouchableOpacity>

          <Text style={styles.footerText}>
            Pull to refresh for the latest trips.
          </Text>
        </ScrollView>
      </Animated.View>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#f8f9fa' 
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    padding: 20,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 20,
    marginBottom: 10,
  },
  errorText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: '#00B894',
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 25,
  },
  retryText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  header: {
    paddingHorizontal: 15,
    paddingTop: 15,
    paddingBottom: 10,
    backgroundColor: '#fff',
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  connectionStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
    gap: 6,
  },
  connectionText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },
  headerActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  searchButton: {
    padding: 8,
    backgroundColor: '#f0f0f0',
    borderRadius: 20,
  },
  filterButton: {
    padding: 8,
    backgroundColor: '#f0f0f0',
    borderRadius: 20,
    position: 'relative',
  },
  filterIndicator: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#00B894',
  },
  liveButton: {
    padding: 8,
    backgroundColor: '#f0f0f0',
    borderRadius: 20,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    marginHorizontal: 15,
    marginVertical: 10,
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#eee',
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#333',
  },
  newTripsBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#00B894',
    paddingVertical: 8,
    paddingHorizontal: 15,
    marginHorizontal: 15,
    borderRadius: 20,
    gap: 8,
  },
  newTripsText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
    textAlign: 'center',
  },
  summaryCard: {
    backgroundColor: '#fff',
    margin: 15,
    padding: 20,
    borderRadius: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  summaryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  summaryTitle: {
    fontSize: 14,
    color: '#666',
  },
  syncText: {
    fontSize: 11,
    color: '#999',
  },
  summaryAmount: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#00B894',
    marginBottom: 5,
  },
  summarySubtitle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  tripCount: {
    fontSize: 14,
    color: '#666',
  },
  averageFare: {
    fontSize: 14,
    color: '#666',
  },
  filterContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  filterButtonSmall: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
  },
  filterButtonActive: {
    backgroundColor: '#00B894',
  },
  filterText: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  filterTextActive: {
    color: '#fff',
  },
  analyticsContainer: {
    paddingHorizontal: 15,
    marginBottom: 15,
  },
  analyticsCard: {
    width: 120,
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 12,
    marginRight: 10,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  analyticsValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginVertical: 5,
  },
  analyticsLabel: {
    fontSize: 12,
    color: '#666',
  },
  tripCountContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: 15,
    marginBottom: 15,
  },
  tripCountText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  searchQueryText: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  exportContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  exportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#00B894',
    gap: 5,
  },
  exportText: {
    fontSize: 12,
    color: '#00B894',
    fontWeight: '500',
  },
  tripList: {
    paddingHorizontal: 15,
    paddingBottom: 20,
  },
  tripCard: {
    backgroundColor: '#fff',
    marginBottom: 12,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  tripCardContent: {
    padding: 15,
  },
  tripHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  tripDate: {
    fontSize: 12,
    color: '#999',
    marginBottom: 2,
  },
  passengerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  fareContainer: {
    alignItems: 'flex-end',
  },
  tripFare: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#00B894',
  },
  tipText: {
    fontSize: 11,
    color: '#FFD700',
    fontWeight: '500',
    marginTop: 2,
  },
  routeInfo: {
    marginBottom: 10,
  },
  routeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 3,
  },
  routeText: {
    fontSize: 13,
    color: '#666',
    marginLeft: 8,
    flex: 1,
  },
  routeDivider: {
    height: 1,
    backgroundColor: '#eee',
    marginLeft: 20,
    marginVertical: 5,
  },
  tripFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 5,
  },
  tripMeta: {
    flexDirection: 'row',
    gap: 15,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    color: '#666',
  },
  rightSection: {
    alignItems: 'flex-end',
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
    gap: 2,
  },
  ratingText: {
    fontSize: 12,
    color: '#666',
    marginLeft: 5,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '500',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 50,
    marginTop: 20,
  },
  emptyText: {
    fontSize: 18,
    color: '#666',
    marginTop: 20,
    fontWeight: '600',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 10,
    textAlign: 'center',
  },
  clearSearchButton: {
    marginTop: 15,
    paddingHorizontal: 20,
    paddingVertical: 8,
    backgroundColor: '#00B894',
    borderRadius: 20,
  },
  clearSearchText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  syncButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#00B894',
    marginHorizontal: 15,
    marginBottom: 15,
    padding: 12,
    borderRadius: 10,
    gap: 8,
  },
  syncButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  footerText: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    marginBottom: 30,
    paddingHorizontal: 15,
    fontStyle: 'italic',
  },
});

export default TripHistoryScreen;