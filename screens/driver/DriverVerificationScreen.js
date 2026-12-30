// screens/driver/DriverVerificationScreen.js
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Image,
  Platform,
  PermissionsAndroid,
  ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/FontAwesome';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import apiClient from '@src/services/api/client';
import { getUserData } from '@src/utils/userStorage';

const INITIAL_VERIFICATION_DATA = {
  licenseNumber: '',
  licenseExpiry: '',
  vehiclePlate: '',
  vehicleModel: '',
  vehicleColor: '',
  vehicleYear: '',
  insuranceNumber: '',
  insuranceExpiry: '',
  nationalIdNumber: '',
  idType: 'national_id',
};

const INITIAL_DOCUMENTS = {
  licenseFront: null,
  licenseBack: null,
  vehicleFront: null,
  vehicleBack: null,
  insuranceDoc: null,
  nationalIdFront: null,
  nationalIdBack: null,
  passportPhoto: null,
};

export default function DriverVerificationScreen({ navigation }) {
  const [verificationData, setVerificationData] = useState(
    INITIAL_VERIFICATION_DATA
  );
  const [documents, setDocuments] = useState(INITIAL_DOCUMENTS);
  const [loading, setLoading] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(true);
  const [uploadProgress, setUploadProgress] = useState({});
  const [verificationStatus, setVerificationStatus] = useState(
    'not_submitted'
  );

  const navigateToDriverDashboard = () => {
    const parent = navigation.getParent?.();
    if (parent?.replace) {
      parent.replace('DriverStack');
    } else {
      navigation.replace('DriverStack');
    }
  };

  useEffect(() => {
    let mounted = true;

    const initialize = async () => {
      try {
        const localVerified = await AsyncStorage.getItem('driver_verified');
        if (localVerified === 'true') {
          navigateToDriverDashboard();
          return;
        }

        try {
          const statusResponse = await apiClient.get(
            '/drivers/verification/status'
          );
          if (
            mounted &&
            statusResponse.data.verificationStatus === 'approved'
          ) {
            await AsyncStorage.setItem('driver_verified', 'true');
            navigateToDriverDashboard();
            return;
          }
        } catch (statusError) {
          console.log('Status check failed:', statusError.message);
        }

        try {
          const userData = await getUserData();
          const existing = userData?.driverProfile?.verificationData;
          if (mounted && existing) {
            setVerificationData((current) => ({
              ...current,
              ...existing,
            }));
            setVerificationStatus(
              userData.driverProfile.verificationStatus || 'not_submitted'
            );
            setDocuments(
              userData.driverProfile.documents || INITIAL_DOCUMENTS
            );
          }
        } catch (storageError) {
          console.log('Could not load saved verification:', storageError.message);
        }
      } finally {
        if (mounted) {
          setCheckingStatus(false);
        }
      }
    };

    initialize();
    return () => {
      mounted = false;
    };
  }, []);

  const handleInputChange = (field, value) => {
    if (field === 'nationalIdNumber') {
      setVerificationData((previous) => ({
        ...previous,
        [field]: value.replace(/\D/g, '').slice(0, 8),
      }));
      return;
    }

    if (field === 'vehiclePlate') {
      setVerificationData((previous) => ({
        ...previous,
        [field]: value.toUpperCase().slice(0, 10),
      }));
      return;
    }

    setVerificationData((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const requestCameraPermission = async () => {
    if (Platform.OS !== 'android') {
      return true;
    }

    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.CAMERA
    );
    return granted === PermissionsAndroid.RESULTS.GRANTED;
  };

  const takePhoto = async (documentType) => {
    const permitted = await requestCameraPermission();
    if (!permitted) {
      Alert.alert('Permission Denied', 'Camera permission is required.');
      return;
    }

    launchCamera(
      { mediaType: 'photo', quality: 0.8, cameraType: 'back' },
      (response) => {
        if (response.didCancel || response.errorCode) {
          return;
        }
        if (response.assets?.[0]) {
          handleImage(documentType, response.assets[0]);
        }
      }
    );
  };

  const chooseFromGallery = (documentType) => {
    launchImageLibrary({ mediaType: 'photo', quality: 0.8 }, (response) => {
      if (response.didCancel || response.errorCode) {
        return;
      }
      if (response.assets?.[0]) {
        handleImage(documentType, response.assets[0]);
      }
    });
  };

  const handleImage = async (documentType, image) => {
    const document = {
      uri: image.uri,
      fileName: image.fileName || `${documentType}.jpg`,
      type: image.type || 'image/jpeg',
      fileSize: image.fileSize,
      uploaded: false,
    };

    setDocuments((previous) => ({
      ...previous,
      [documentType]: document,
    }));
    await uploadDocument(documentType, document);
  };

  const uploadDocument = async (documentType, document) => {
    try {
      setUploadProgress((previous) => ({
        ...previous,
        [documentType]: { progress: 10, status: 'uploading' },
      }));

      const formData = new FormData();
      formData.append('file', {
        uri: document.uri,
        type: document.type,
        name: document.fileName,
      });
      formData.append('documentType', documentType);

      const response = await apiClient.uploadFile(
        formData,
        '/drivers/verification/upload'
      );

      setDocuments((previous) => ({
        ...previous,
        [documentType]: {
          ...document,
          uploaded: true,
          serverUrl: response.data.url,
          documentId: response.data.documentId,
        },
      }));
      setUploadProgress((previous) => ({
        ...previous,
        [documentType]: { progress: 100, status: 'uploaded' },
      }));
    } catch (error) {
      console.error('Upload failed:', error.message);
      setUploadProgress((previous) => ({
        ...previous,
        [documentType]: { progress: 0, status: 'error' },
      }));
      Alert.alert('Upload Failed', error.message || 'Please try again');
    }
  };

  const showImageOptions = (documentType) => {
    Alert.alert('Upload Document', 'Choose:', [
      { text: 'Take Photo', onPress: () => takePhoto(documentType) },
      {
        text: 'Choose from Gallery',
        onPress: () => chooseFromGallery(documentType),
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const validateData = () => {
    if (
      !verificationData.licenseNumber ||
      verificationData.licenseNumber.length < 5
    ) {
      Alert.alert('Invalid License', 'Please enter a valid license number');
      return false;
    }

    if (
      !verificationData.nationalIdNumber ||
      verificationData.nationalIdNumber.length !== 8
    ) {
      Alert.alert(
        'Invalid ID',
        'National ID / Passport number must be exactly 8 digits'
      );
      return false;
    }

    const plateRegex = /^[A-Z]{2}\s?\d{1,4}$/;
    if (!plateRegex.test(verificationData.vehiclePlate.replace(/\s/g, ''))) {
      Alert.alert('Invalid Plate', 'Format: BL 1234');
      return false;
    }

    if (!documents.licenseFront || !documents.vehicleFront) {
      Alert.alert(
        'Missing Documents',
        'Upload license front and vehicle front'
      );
      return false;
    }

    return true;
  };

  const submitVerification = async () => {
    if (!validateData()) {
      return;
    }

    setLoading(true);
    try {
      await apiClient.post('/drivers/verification/submit', {
        licenseNumber: verificationData.licenseNumber,
        licenseExpiry: verificationData.licenseExpiry,
        vehiclePlate: verificationData.vehiclePlate,
        vehicleModel: verificationData.vehicleModel,
        vehicleColor: verificationData.vehicleColor,
        vehicleYear: verificationData.vehicleYear,
        nationalIdNumber: verificationData.nationalIdNumber,
        idType: verificationData.idType,
      });

      await AsyncStorage.setItem('driver_verified', 'true');
      setVerificationStatus('approved');

      Alert.alert(
        'Verification Submitted',
        'Your verification has been saved. You can now start driving.',
        [{ text: 'Continue', onPress: navigateToDriverDashboard }]
      );
    } catch (error) {
      console.error('Submit failed:', error.message);
      Alert.alert(
        'Error',
        error.response?.data?.detail || 'Failed to submit verification'
      );
    } finally {
      setLoading(false);
    }
  };

  const DocumentUpload = ({ title, documentType, required = true }) => {
    const document = documents[documentType];
    const progress = uploadProgress[documentType];

    return (
      <View style={styles.documentSection}>
        <Text style={styles.documentTitle}>
          {title} {required && <Text style={styles.required}>*</Text>}
        </Text>
        <TouchableOpacity
          style={[
            styles.uploadButton,
            document?.uploaded && styles.uploadedButton,
          ]}
          onPress={() => showImageOptions(documentType)}
          disabled={progress?.status === 'uploading'}
        >
          {progress?.status === 'uploading' ? (
            <View style={styles.uploadingContainer}>
              <ActivityIndicator size="large" color="#00B894" />
              <Text style={styles.uploadingText}>
                Uploading... {progress.progress}%
              </Text>
            </View>
          ) : document ? (
            <View style={styles.uploadedContainer}>
              <Image
                source={{ uri: document.uri }}
                style={styles.previewImage}
              />
              <View style={styles.uploadedInfo}>
                <Icon
                  name={document.uploaded ? 'cloud' : 'cloud-upload'}
                  size={20}
                  color={document.uploaded ? '#4CAF50' : '#FF9800'}
                />
                <Text style={styles.uploadedText}>
                  {document.uploaded ? 'Uploaded' : 'Ready'}
                </Text>
              </View>
            </View>
          ) : (
            <View style={styles.uploadPlaceholder}>
              <Icon name="cloud-upload" size={32} color="#666" />
              <Text style={styles.uploadText}>Tap to Upload</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>
    );
  };

  if (checkingStatus) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#00B894" />
        <Text style={styles.loadingText}>Checking verification...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.statusBar}>
        <Text style={styles.statusText}>Connected • Auto-save enabled</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.header}>Driver Verification</Text>
        <Text style={styles.subHeader}>
          Complete your profile to start driving
        </Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Identity Verification</Text>
          <View style={styles.idTypeButtons}>
            <TouchableOpacity
              style={[
                styles.idTypeButton,
                verificationData.idType === 'national_id' &&
                  styles.idTypeButtonActive,
              ]}
              onPress={() => handleInputChange('idType', 'national_id')}
            >
              <Text
                style={[
                  styles.idTypeButtonText,
                  verificationData.idType === 'national_id' &&
                    styles.idTypeButtonTextActive,
                ]}
              >
                National ID
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.idTypeButton,
                verificationData.idType === 'passport' &&
                  styles.idTypeButtonActive,
              ]}
              onPress={() => handleInputChange('idType', 'passport')}
            >
              <Text
                style={[
                  styles.idTypeButtonText,
                  verificationData.idType === 'passport' &&
                    styles.idTypeButtonTextActive,
                ]}
              >
                Passport
              </Text>
            </TouchableOpacity>
          </View>

          <TextInput
            style={styles.input}
            placeholder={
              verificationData.idType === 'national_id'
                ? 'National ID Number (8 digits)'
                : 'Passport Number (8 digits)'
            }
            value={verificationData.nationalIdNumber}
            onChangeText={(text) =>
              handleInputChange('nationalIdNumber', text)
            }
            keyboardType="numeric"
            maxLength={8}
            placeholderTextColor="#999"
          />
          <DocumentUpload
            title="ID Front Photo"
            documentType="nationalIdFront"
            required
          />
          <DocumentUpload
            title="ID Back Photo"
            documentType="nationalIdBack"
            required={false}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Driver's License</Text>
          <TextInput
            style={styles.input}
            placeholder="License Number *"
            value={verificationData.licenseNumber}
            onChangeText={(text) =>
              handleInputChange('licenseNumber', text)
            }
            placeholderTextColor="#999"
          />
          <TextInput
            style={styles.input}
            placeholder="Expiry (DD/MM/YYYY)"
            value={verificationData.licenseExpiry}
            onChangeText={(text) =>
              handleInputChange('licenseExpiry', text)
            }
            placeholderTextColor="#999"
          />
          <DocumentUpload
            title="License Front"
            documentType="licenseFront"
            required
          />
          <DocumentUpload
            title="License Back"
            documentType="licenseBack"
            required={false}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Vehicle Information</Text>
          <TextInput
            style={styles.input}
            placeholder="Plate Number (e.g., BL 1234)"
            value={verificationData.vehiclePlate}
            onChangeText={(text) =>
              handleInputChange('vehiclePlate', text)
            }
            placeholderTextColor="#999"
          />
          <TextInput
            style={styles.input}
            placeholder="Vehicle Model"
            value={verificationData.vehicleModel}
            onChangeText={(text) =>
              handleInputChange('vehicleModel', text)
            }
            placeholderTextColor="#999"
          />
          <View style={styles.row}>
            <TextInput
              style={[styles.input, styles.halfInput]}
              placeholder="Color"
              value={verificationData.vehicleColor}
              onChangeText={(text) =>
                handleInputChange('vehicleColor', text)
              }
              placeholderTextColor="#999"
            />
            <TextInput
              style={[styles.input, styles.halfInput]}
              placeholder="Year"
              value={verificationData.vehicleYear}
              onChangeText={(text) =>
                handleInputChange('vehicleYear', text)
              }
              keyboardType="numeric"
              placeholderTextColor="#999"
            />
          </View>
          <DocumentUpload
            title="Vehicle Front"
            documentType="vehicleFront"
            required
          />
          <DocumentUpload
            title="Vehicle Back"
            documentType="vehicleBack"
            required={false}
          />
        </View>

        <TouchableOpacity
          style={[styles.submitButton, loading && styles.submitButtonDisabled]}
          onPress={submitVerification}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitButtonText}>Submit Verification</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  loadingText: { marginTop: 12, color: '#666', fontSize: 16 },
  statusBar: {
    paddingVertical: 8,
    paddingHorizontal: 15,
    backgroundColor: '#4CAF50',
  },
  statusText: { color: '#fff', fontSize: 12, fontWeight: '500' },
  scrollContent: { paddingBottom: 24 },
  header: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginTop: 20,
    color: '#333',
  },
  subHeader: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 30,
    color: '#666',
    paddingHorizontal: 20,
  },
  section: {
    marginBottom: 25,
    marginHorizontal: 20,
    padding: 20,
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 15,
    color: '#333',
  },
  idTypeButtons: { flexDirection: 'row', marginBottom: 15 },
  idTypeButton: {
    flex: 1,
    padding: 12,
    borderWidth: 2,
    borderColor: '#ddd',
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  idTypeButtonActive: {
    borderColor: '#00B894',
    backgroundColor: '#E8F8F5',
  },
  idTypeButtonText: { fontSize: 14, fontWeight: '500', color: '#666' },
  idTypeButtonTextActive: { color: '#00B894', fontWeight: '600' },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 15,
    marginBottom: 15,
    fontSize: 16,
    backgroundColor: '#fff',
    color: '#333',
  },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  halfInput: { width: '48%' },
  documentSection: { marginBottom: 20 },
  documentTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 10,
  },
  required: { color: 'red' },
  uploadButton: {
    borderWidth: 2,
    borderColor: '#ddd',
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    backgroundColor: '#fafafa',
    minHeight: 120,
  },
  uploadedButton: {
    borderColor: '#4CAF50',
    borderStyle: 'solid',
    backgroundColor: '#E8F5E8',
  },
  uploadPlaceholder: { alignItems: 'center' },
  uploadText: { marginTop: 8, color: '#666', fontSize: 16 },
  uploadingContainer: { alignItems: 'center', width: '100%' },
  uploadingText: { marginTop: 10, color: '#00B894' },
  uploadedContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  previewImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 15,
  },
  uploadedInfo: { flex: 1, alignItems: 'center' },
  uploadedText: { color: '#666', fontSize: 14, marginTop: 4 },
  submitButton: {
    backgroundColor: '#00B894',
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
    marginHorizontal: 20,
    marginVertical: 20,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  submitButtonDisabled: { backgroundColor: '#ccc' },
  submitButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
});
