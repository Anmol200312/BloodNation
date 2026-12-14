from account.models import (
    User, Donor, Doctor, Hospital, Patient, BloodRequest,
    BloodStock, BloodDonation, BloodMobileVan, DonorScreeningSummary, BLOOD_GROUPS
)
from rest_framework.serializers import ModelSerializer
from rest_framework import serializers
from django.db import transaction


class UserSerializer(ModelSerializer):
    confirm_password = serializers.CharField(write_only=True,required=True)
    name = serializers.SerializerMethodField()
    hospital = serializers.SerializerMethodField()
    class Meta:
        model = User
        fields = ['id','name','email','password','confirm_password','role','hospital','is_active']
        extra_kwargs = {'password':{'write_only':True},'role':{'read_only':True},'is_active':{'read_only':True}}

    def get_name(self,obj):
        if hasattr(obj,'doctor_profile'):
            return obj.doctor_profile.name
        elif hasattr(obj,'donor_profile'):
            return obj.donor_profile.name
        elif hasattr(obj,'patient_profile'):
            return obj.patient_profile.name
        elif hasattr(obj,'hospital_profile'):
            return obj.hospital_profile.name
        return "Super Admin"

    def get_hospital(self,obj):
        if hasattr(obj,'doctor_profile') and obj.doctor_profile.hospital:
            return obj.doctor_profile.hospital.name
        elif hasattr(obj,'donor_profile') and obj.donor_profile.admit_hospital:
            return obj.donor_profile.admit_hospital.name
        elif hasattr(obj,'patient_profile') and obj.patient_profile.current_hospital:
            return obj.patient_profile.current_hospital.name
        elif hasattr(obj,'hospital_profile'):
            return obj.hospital_profile.name
        return "N/A"

        

    def validate(self,attrs):
        if attrs['password'] != attrs['confirm_password']:
            raise serializers.ValidationError({'password':"Password and confirm password should match"})
        return attrs
    
    def create(self,validated_data):
        validated_data.pop('confirm_password')
        return User.objects.create_user(**validated_data)


class HospitalSerializer(ModelSerializer):
    user = UserSerializer()
    base_unit_charge = serializers.DecimalField(max_digits=8, decimal_places=2, read_only=True)
    gst_amount_per_unit = serializers.DecimalField(max_digits=8, decimal_places=2, read_only=True)
    per_unit_charge = serializers.DecimalField(max_digits=8, decimal_places=2, read_only=True)

    class Meta:
        model = Hospital
        fields = [
            'id', 'user', 'name', 'license_number', 'address', 'city',
            'contact_number', 'is_verified',
            'testing_and_processing_fee', 'storage_and_handling_fee',
            'logistics_travel_charge', 'gst_percentage',
            'base_unit_charge', 'gst_amount_per_unit', 'per_unit_charge'
        ]
        extra_kwargs = {'is_verified':{'read_only':True}}
    
    @transaction.atomic
    def create(self, validated_data):
        user_data = validated_data.pop('user')
        user_data.pop('confirm_password')
        user = User.objects.create_user(role='hospital', **user_data)
        return Hospital.objects.create(user=user, **validated_data)

class DoctorSerializer(ModelSerializer):
    user = UserSerializer()
    hospital_details = HospitalSerializer(source='hospital',read_only = True)
    email = serializers.EmailField(source='user.email', read_only=True)
    class Meta:
        model = Doctor
        fields = ['user','name','email','specialization','license_number','hospital','hospital_details','current_blood_group']

    @transaction.atomic
    def create(self,validated_data):
        user_data = validated_data.pop('user')
        user_serializer = UserSerializer(data=user_data)
        user_serializer.is_valid(raise_exception=True)
        user = user_serializer.save(role='doctor')
        return Doctor.objects.create(user=user,**validated_data)


class DonorSerializer(ModelSerializer):
    user = UserSerializer()
    hospital_details = HospitalSerializer(source='admit_hospital', read_only=True)
    email = serializers.EmailField(source='user.email', read_only=True)
    class Meta:
        model = Donor
        fields = ['user','name','email','city','blood_group','last_donation_date','address','is_eligible', 'admit_hospital', 'hospital_details', 'disease_history']
        extra_kwargs = {'is_eligible':{'read_only':True}}

    @transaction.atomic
    def create(self,validated_data):
        user_data = validated_data.pop('user')
        user_serializer = UserSerializer(data=user_data)
        user_serializer.is_valid(raise_exception=True)
        user = user_serializer.save(role='donor')
        return Donor.objects.create(user=user,**validated_data)


class PatientSerializer(ModelSerializer):
    user = UserSerializer()
    hospital_details = HospitalSerializer(source='current_hospital', read_only=True)
    email = serializers.EmailField(source='user.email', read_only=True)
    class Meta:
        model = Patient
        fields = ['user', 'name','email','city','blood_group_required', 'disease_history', 'current_hospital','hospital_details']

    @transaction.atomic
    def create(self,validated_data):
        user_data = validated_data.pop('user')
        user_serializer = UserSerializer(data=user_data)
        user_serializer.is_valid(raise_exception=True)
        user = user_serializer.save(role='patient')
        return Patient.objects.create(user=user,**validated_data)

class BloodMobileVanSerializer(ModelSerializer):
    hospital_name = serializers.CharField(source='hospital.name', read_only=True)
    class Meta:
        model = BloodMobileVan
        fields = [
            'id', 'hospital', 'hospital_name', 'van_number', 'area_pincode',
            'dispatch_date', 'staff_details', 'tracking_status',
            'current_latitude', 'current_longitude', 'last_location_updated','estimated_arrival_minutes'
        ]

class DonorScreeningSummarySerializer(ModelSerializer):
    class Meta:
        model = DonorScreeningSummary
        fields = [
            'id', 'hemoglobin_level', 'blood_pressure', 'blood_group',
            'transfusion_readiness', 'counseling_protocol_note', 'created_at'
        ]

def get_pincode_pool_info(pincode):
    if not pincode:
        return None
    req_count = BloodRequest.objects.filter(
        donation_location='home',
        donor_pincode=pincode,
        status__in=['approved', 'scheduled'],
        accepted_by_donor__isnull=False
    ).count()
    don_count = BloodDonation.objects.filter(
        donation_location='home',
        donor_pincode=pincode,
        status__in=['pending', 'scheduled']
    ).count()
    total = req_count + don_count
    return {
        "pincode": pincode,
        "current_count": total,
        "required_min": 1, # "required_min": 5,
        "is_van_eligible": total >= 1, # "is_van_eligible": total >= 5,
        "safety_notice": "Blood collection cannot be performed inside a house. A sterile Blood Mobile Van will arrive at your area once a minimum of 5 home donation requests are pooled."
    }

class BloodRequestSerializer(ModelSerializer):
    hospital_details = HospitalSerializer(source='hospital', read_only=True)
    patient_details = PatientSerializer(source='patient', read_only=True)
    doctor_details = DoctorSerializer(source='assigned_doctor', read_only=True)
    donor_details = DonorSerializer(source='accepted_by_donor', read_only=True)
    billing_breakup = serializers.SerializerMethodField()
    total_amount = serializers.SerializerMethodField()
    assigned_van_details = BloodMobileVanSerializer(source='assigned_van', read_only=True)
    screening_summary = DonorScreeningSummarySerializer(read_only=True)
    area_pool_status = serializers.SerializerMethodField()

    class Meta:
        model = BloodRequest
        fields = '__all__'

        read_only_fields = (
            'patient',
            'status',
            'request_group_id',
            'payment_status',
            'qr_token',
            'is_qr_used',
            'donor_qr_token',
            'is_donor_qr_used',
            'created_at',
        )

    def get_total_amount(self, obj):
        return obj.units_required * obj.hospital.per_unit_charge

    def get_area_pool_status(self, obj):
        if obj.donation_location == 'home':
            return get_pincode_pool_info(obj.donor_pincode)
        return None

    def validate(self, attrs):
        donation_location = attrs.get('donation_location', getattr(self.instance, 'donation_location', 'hospital'))
        donor = attrs.get('accepted_by_donor', getattr(self.instance, 'accepted_by_donor', None))
        home_address = attrs.get('donor_home_address', getattr(self.instance, 'donor_home_address', None))
        pincode = attrs.get('donor_pincode', getattr(self.instance, 'donor_pincode', None))

        if donation_location == 'home' and donor:
            if not home_address and not donor.address:
                raise serializers.ValidationError({
                    "donor_home_address": "For home blood donation address is mandatory"
                })
            if not pincode:
                raise serializers.ValidationError({"donor_pincode": "Area pincode is required to check Blood Van availability (min 5 requests)"})
        return attrs

    def get_billing_breakup(self, obj):
        h = obj.hospital
        units = obj.units_required
        return {
            "units": units,
            "blood_cost": "0.00", 
            "testing_and_processing_total": h.testing_and_processing_fee * units,
            "storage_and_handling_total": h.storage_and_handling_fee * units,
            "logistics_travel_total": h.logistics_travel_charge * units,
            "gst_percentage": h.gst_percentage,
            "gst_total": h.gst_amount_per_unit * units,
            "per_unit_charge": h.per_unit_charge,
            "grand_total": h.per_unit_charge * units
        }

class HospitalScheduleSerializer(serializers.Serializer):
    hospital_id = serializers.IntegerField()
    patient_delivery_date = serializers.DateTimeField()

class HospitalDeliveryItemSerializer(serializers.Serializer):
    hospital_id = serializers.IntegerField()
    patient_delivery_date = serializers.DateTimeField()

class BulkRequestSerializer(serializers.Serializer):
    hospital = HospitalDeliveryItemSerializer(
        many=True,
        min_length=1,
        max_length=5,
        error_messages={
            "min_length": "Please select atleast one hospital",
            "max_length": "You can only select 5 hospitals"
        }
    )
    blood_group_required = serializers.ChoiceField(choices=BLOOD_GROUPS)
    units_required = serializers.IntegerField(min_value=1, default=1)
    reason = serializers.CharField(required=False, allow_blank=True)

class BloodStockSerializer(ModelSerializer):
    hospital_details = HospitalSerializer(source='hospital',read_only = True)
    class Meta:
        model = BloodStock
        fields = '__all__'

class BloodDonationSerializer(ModelSerializer):
    hospital_details = HospitalSerializer(source='hospital', read_only=True)
    donor_details = DonorSerializer(source='donor', read_only=True)
    assigned_van_details = BloodMobileVanSerializer(source='assigned_van', read_only=True)
    screening_summary = DonorScreeningSummarySerializer(read_only=True)
    area_pool_status = serializers.SerializerMethodField()

    class Meta:
        model = BloodDonation
        fields = '__all__'
        read_only_fields = ('donor', 'status', 'donor_qr_token', 'is_donor_qr_used', 'created_at')

    def validate(self, attrs):
        donation_location = attrs.get('donation_location', getattr(self.instance, 'donation_location', 'hospital'))
        donor = attrs.get('donor', getattr(self.instance, 'donor', None))
        home_address = attrs.get('donor_home_address', getattr(self.instance, 'donor_home_address', None))

        if donation_location == 'home' and donor:
            if not home_address and not donor.address:
                raise serializers.ValidationError({
                    "donor_home_address": "For home donation and for donor profile address is mandatory"
                })
        return attrs
    
    def get_area_pool_status(self, obj):
        if obj.donation_location == 'home':
            return get_pincode_pool_info(obj.donor_pincode)
        return None

class HospitalDetailSerializer(ModelSerializer):
    doctors = DoctorSerializer(many=True, read_only=True)
    donors = DonorSerializer(many=True, read_only=True)
    patients = PatientSerializer(many=True, read_only=True)
    blood_stock = BloodStockSerializer(many=True, read_only=True)
    blood_requests = BloodRequestSerializer(source='blood_request',many=True, read_only=True)

    class Meta:
        model = Hospital
        fields = [
            'id', 'name', 'license_number', 'address', 'city', 'contact_number',
            'is_verified', 'doctors', 'donors', 'patients', 'blood_stock', 'blood_requests'
        ]

class AdminDashboardSerializer(serializers.Serializer):
    admin_name = serializers.CharField(required=False)
    admin_phone = serializers.IntegerField(required=False)
    admin_email = serializers.EmailField(required=False)
    total_hospitals = serializers.IntegerField()
    total_doctors = serializers.IntegerField()
    total_donors = serializers.IntegerField()
    total_patients = serializers.IntegerField()
    total_blood_requests = serializers.IntegerField()
    completed_requests = serializers.IntegerField()
    left_requests = serializers.IntegerField()

    hospitals = HospitalDetailSerializer(many=True, read_only=True)
    all_users = UserSerializer(many=True, read_only=True)
    blood_requests = BloodRequestSerializer(many=True, read_only=True)
    blood_donations = BloodDonationSerializer(many=True, read_only=True)


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField(required=True)
    password = serializers.CharField(write_only = True,required=True)


class ResetPasswordSerializer(serializers.Serializer):
    email = serializers.EmailField(required=True)


class ResetPasswordConfirmSerializer(serializers.Serializer):
    new_password = serializers.CharField(write_only=True,min_length=8,required=True)
    confirm_password = serializers.CharField(write_only=True,min_length=8,required=True)

    def validate(self,attrs):
        if attrs['new_password'] != attrs['confirm_password']:
            raise serializers.ValidationError({"password":"Passwords dont match"})
        return attrs


class ChangePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField(write_only=True,required=True)
    new_password = serializers.CharField(write_only=True,min_length=8,required=True)
    confirm_password = serializers.CharField(write_only=True,min_length=8,required=True)

    def validate(self,attrs):
        if attrs['new_password'] != attrs['confirm_password']:
            raise serializers.ValidationError({"password":"Passwords dont match"})
        return attrs

class ProfilePicSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['profile_pic']


class ChatBotSerializer(serializers.Serializer):
    input_field = serializers.CharField(max_length=500,trim_whitespace=True,required=True,error_messages={
            "blank": "Please type a message.",
            "max_length": "Please keep your question under 500 characters."
        }
    )

    ALLOWED_KEYWORDS = [
        'blood', 'donate', 'donation', 'donor', 'patient', 'hospital', 'doctor',
        'bloodnation', 'blood nation', 'stock', 'unit', 'units', 'group', 'plasma',
        'platelet', 'platelets', 'rbc', 'hemoglobin', 'eligible', 'eligibility',
        'request', 'emergency', 'transfusion', 'bank', 'register', 'login',
        'dashboard', 'account', 'verify', 'verification', 'appointment', 'home',
        'a+', 'a-', 'b+', 'b-', 'ab+', 'ab-', 'o+', 'o-', 'positive', 'negative',
        'hi', 'hello', 'hey', 'namaste'
    ]

    def validate_input_field(self,value):
        text_lower = value.lower()
        is_matched = False
        for keyword in self.ALLOWED_KEYWORDS:
            if keyword in text_lower:
                is_matched = True
                break

        if not is_matched:
            raise serializers.ValidationError(
                "I am the BloodNation AI Assistant. I can only answer questions related to Blood, BloodNation, Blood Donation, and Blood Availability."
            )
        return value


