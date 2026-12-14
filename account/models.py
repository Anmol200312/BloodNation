from django.db import models
import uuid
from django.contrib.auth.models import BaseUserManager,AbstractBaseUser,PermissionsMixin
from decimal import Decimal

class UserManager(BaseUserManager):
    def create_user(self,email,password=None,**extrafields):
        if not email:
            raise ValueError("User must have a valid email")
        extrafields.setdefault('is_active',False)
        extrafields.setdefault('is_staff',False)
        extrafields.setdefault('is_superuser',False)
        extrafields.setdefault('role', 'donor')

        user = self.model(email=self.normalize_email(email),**extrafields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self,email,password=None,**extrafields):
        extrafields.setdefault('is_active',True)
        extrafields.setdefault('is_staff',True)
        extrafields.setdefault('is_superuser',True)
        extrafields.setdefault('role', 'admin')

        if extrafields.get('is_staff') is not True:
            raise ValueError("Superuser must be is_staff as True")
        if extrafields.get('is_active') is not True:
            raise ValueError("Superuser must be is_active as True")

        user = self.create_user(email,password,**extrafields)
        return user

class User(AbstractBaseUser,PermissionsMixin):
    ROLE_CHOICES = (
        ('doctor', 'Doctor'),
        ('donor', 'Donor'),
        ('patient', 'Patient'),
        ('hospital','Hospital'),
        ('admin', 'Admin'),
    )
    email = models.EmailField(max_length=50,unique=True)
    role = models.CharField(max_length=15, choices=ROLE_CHOICES)
    is_active = models.BooleanField(default=False)
    is_staff = models.BooleanField(default=False)
    is_superuser = models.BooleanField(default=False)
    profile_pic = models.ImageField(upload_to='profile_pics/', null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    groups = models.ManyToManyField(
        'auth.Group',
        related_name='custom_user_groups',
        blank=True,
        help_text='The groups this user belongs to.',
        verbose_name='groups',
    )
    user_permissions = models.ManyToManyField(
        'auth.Permission',
        related_name='custom_user_permissions',
        blank=True,
        help_text='Specific permissions for this user.',
        verbose_name='user permissions',
    )

    USERNAME_FIELD = 'email'
    objects = UserManager()
    REQUIRED_FIELDS = []

    def __str__(self):
        return self.email

    def has_perm(self,perm,object=None):
        return self.is_superuser

    def has_module_perms(self,app_label):
        return self.is_superuser

BLOOD_GROUPS = (('A+', 'A+'), ('A-', 'A-'), ('B+', 'B+'), ('AB+', 'AB+'), ('AB-', 'AB-'), ('O+', 'O+'), ('O-', 'O-'),('B-', 'B-')) 

class Hospital(models.Model):
    user = models.OneToOneField(User,on_delete=models.CASCADE,related_name='hospital_profile',null=True,blank=True)
    name = models.CharField(max_length=150)
    license_number = models.CharField(max_length=50, unique=True)
    address = models.TextField()
    city = models.CharField(max_length=50)
    contact_number = models.CharField(max_length=15)
    is_verified = models.BooleanField(default=False) 

    reception_pin = models.CharField(max_length=6,default='0987')

    testing_and_processing_fee = models.DecimalField(max_digits=8, decimal_places=2, default=750.00)
    storage_and_handling_fee = models.DecimalField(max_digits=8, decimal_places=2, default=100.00)
    logistics_travel_charge = models.DecimalField(max_digits=8, decimal_places=2, default=100.00)
    gst_percentage = models.DecimalField(max_digits=5, decimal_places=2, default=5.00) # e.g. 5% ya 0% (healthcare exemptions ke hisaab se)

    @property
    def base_unit_charge(self):
        return (
            self.testing_and_processing_fee +
            self.storage_and_handling_fee +
            self.logistics_travel_charge
        )

    @property
    def gst_amount_per_unit(self):
        return round((self.base_unit_charge * self.gst_percentage) / Decimal('100.00'), 2)

    @property
    def per_unit_charge(self):
        return self.base_unit_charge + self.gst_amount_per_unit

    def __str__(self):
        return f"{self.name} ({self.city})"

class BloodMobileVan(models.Model):
    TRACKING_STATUS = (
        ('scheduled', 'Van Scheduled'),
        ('dispatched', 'Van Dispatched'),
        ('arrived', 'Arrived Outside Location'),
        ('completed', 'Collection Completed'),
    )
    hospital = models.ForeignKey(Hospital, on_delete=models.CASCADE, related_name='mobile_vans')
    van_number = models.CharField(max_length=25)
    area_pincode = models.CharField(max_length=10)
    dispatch_date = models.DateTimeField()
    # Staff format: [{"name": "Dr. Amit", "post": "Medical Officer"}, {"name": "Riya", "post": "Phlebotomist"}]
    staff_details = models.JSONField(default=list)
    estimated_arrival_minutes = models.PositiveIntegerField(default=20)
    
    # Future WebSocket Live Tracking 
    current_latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    current_longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    tracking_status = models.CharField(max_length=20, choices=TRACKING_STATUS, default='scheduled')
    last_location_updated = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.van_number} (Area: {self.area_pincode})"


class AdminProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='admin_profile')
    name = models.CharField(max_length=100)
    phone = models.CharField(max_length=15, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class Doctor(models.Model):
    user = models.OneToOneField(User,on_delete=models.CASCADE,primary_key=True,related_name='doctor_profile')
    name = models.CharField(max_length=100)
    specialization = models.CharField(max_length=100)
    license_number = models.CharField(max_length=50, unique=True)
    hospital = models.ForeignKey(Hospital, on_delete=models.SET_NULL, null=True, related_name='doctors')
    current_blood_group = models.CharField(max_length=3, choices=BLOOD_GROUPS, null=True, blank=True)

    def __str__(self):
        return self.name

class Donor(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, primary_key=True, related_name='donor_profile')
    name = models.CharField(max_length=100)
    city = models.CharField(max_length=50, null=True, blank=True)
    blood_group = models.CharField(max_length=3, choices=BLOOD_GROUPS)
    last_donation_date = models.DateField(null=True, blank=True)
    address = models.TextField(null=True, blank=True)
    is_eligible = models.BooleanField(default=True)
    admit_hospital = models.ForeignKey(Hospital,on_delete=models.SET_NULL,null=True,related_name='donors') 
    disease_history = models.TextField(blank=True, null=True)

    def __str__(self):
        return self.name

class Patient(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, primary_key=True, related_name='patient_profile')
    name = models.CharField(max_length=100)
    city = models.CharField(max_length=50, null=True, blank=True)
    blood_group_required = models.CharField(max_length=3, choices=BLOOD_GROUPS)
    disease_history = models.TextField(blank=True, null=True)
    current_hospital = models.ForeignKey(Hospital, on_delete=models.SET_NULL, null=True, related_name='patients')

    def __str__(self):
        return self.name


class BloodStock(models.Model):
    hospital = models.ForeignKey(Hospital, on_delete=models.CASCADE, related_name='blood_stock')
    blood_group = models.CharField(max_length=3, choices=BLOOD_GROUPS)
    quantity_in_units = models.PositiveIntegerField(default=0)
    last_updated = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('hospital', 'blood_group')
        verbose_name_plural = "Blood Stocks"

    def __str__(self):
        return f"{self.hospital.name} - {self.blood_group}: {self.quantity_in_units} Units"


class BloodRequest(models.Model):
    STATUS_CHOICES = (
        ('pending', 'Pending'),
        ('approved', 'Approved by Doctor'),
        ('scheduled', 'Date Scheduled by Hospital'),
        ('rejected', 'Rejected'),
        ('cancelled', 'Auto-Cancelled (Accepted Elsewhere)'),
        ('completed', 'Blood Donated Successfully')
    )

    DONATION_TYPE_CHOICES = (
        ('hospital', 'At Hospital'),
        ('home', 'Home Collection'),
    )

    PAYMENT_METHOD_CHOICES = (
        ('online','Online Payment'),
        ('cash','Pay at Hospital')
    )

    PAYMENT_STATUS_CHOICES = (
        ('unpaid','Unpaid'),
        ('paid','Completed')
    )
    
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='blood_requests')
    hospital = models.ForeignKey(Hospital, on_delete=models.CASCADE,related_name='blood_request')
    blood_group_required = models.CharField(max_length=3, choices=BLOOD_GROUPS)
    units_required = models.PositiveIntegerField(default=1)
    accepted_by_donor = models.ForeignKey(Donor, on_delete=models.SET_NULL, null=True, blank=True, related_name='accepted_donations')
    donation_location = models.CharField(max_length=15, choices=DONATION_TYPE_CHOICES, default='hospital')
    donor_home_address = models.TextField(null=True, blank=True) 
    is_home_donation_allowed = models.BooleanField(default=False) 
    donor_appointment_date = models.DateTimeField(null=True, blank=True) 
    patient_delivery_date = models.DateTimeField(null=True, blank=True)  
    reason = models.TextField(blank=True, null=True)
    assigned_doctor = models.ForeignKey(Doctor,on_delete=models.SET_NULL,null=True,blank=True,related_name='assigned_blood_requests')
    status = models.CharField(max_length=15, choices=STATUS_CHOICES, default='pending')
    created_at = models.DateTimeField(auto_now_add=True)
    donor_pincode = models.CharField(max_length=10, null=True, blank=True)
    assigned_van = models.ForeignKey(BloodMobileVan, on_delete=models.SET_NULL, null=True, blank=True, related_name='assigned_requests')
    request_group_id = models.UUIDField(default=uuid.uuid4,editable=False)
    payment_method = models.CharField(max_length=10, choices=PAYMENT_METHOD_CHOICES, null=True, blank=True)
    payment_status = models.CharField(max_length=10, choices=PAYMENT_STATUS_CHOICES, default='unpaid')
    qr_token = models.UUIDField(default=uuid.uuid4,unique=True,editable=False)
    is_qr_used = models.BooleanField(default=False)
    donor_qr_token = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    is_donor_qr_used = models.BooleanField(default=False)

    def save(self,*args,**kwargs):
        if self.donation_location == 'home' and not self.donor_home_address and self.accepted_by_donor:
            self.donor_home_address = self.accepted_by_donor.address
        super().save(*args,**kwargs)

    def __str__(self):
        return f"Request by {self.patient.name} for {self.blood_group_required} ({self.status})"

class BloodDonation(models.Model):
    STATUS_CHOICES = (
        ('pending', 'Pending'),
        ('scheduled', 'Date Scheduled'),
        ('completed', 'Donated'),
        ('cancelled', 'Cancelled'),
    )

    DONATION_TYPE_CHOICES = (
        ('hospital', 'At Hospital'),
        ('home', 'Home Collection'),
    )
    donor = models.ForeignKey(Donor, on_delete=models.CASCADE, related_name='donations')
    hospital = models.ForeignKey(Hospital, on_delete=models.CASCADE, related_name='incoming_donations')
    blood_group = models.CharField(max_length=3, choices=BLOOD_GROUPS)
    units = models.PositiveIntegerField(default=1)
    donation_location = models.CharField(max_length=15, choices=DONATION_TYPE_CHOICES, default='hospital')
    donor_home_address = models.TextField(null=True, blank=True)
    is_home_donation_allowed = models.BooleanField(default=False)
    scheduled_date = models.DateTimeField(null=True, blank=True)
    status = models.CharField(max_length=15, choices=STATUS_CHOICES, default='pending')
    created_at = models.DateTimeField(auto_now_add=True)
    donor_pincode = models.CharField(max_length=10, null=True, blank=True)
    assigned_van = models.ForeignKey(BloodMobileVan, on_delete=models.SET_NULL, null=True, blank=True, related_name='assigned_donations')
    donor_qr_token = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    is_donor_qr_used = models.BooleanField(default=False)

    def save(self, *args, **kwargs):
        if self.donation_location == 'home' and not self.donor_home_address and self.donor:
            self.donor_home_address = self.donor.address
        super().save(*args, **kwargs)

    def __str__(self):
        return f"Donation by {self.donor.name} at {self.hospital.name} ({self.status})"

class DonorScreeningSummary(models.Model):
    donor = models.ForeignKey(Donor, on_delete=models.CASCADE, related_name='screening_summaries')
    blood_request = models.OneToOneField(BloodRequest, on_delete=models.CASCADE, null=True, blank=True, related_name='screening_summary')
    blood_donation = models.OneToOneField(BloodDonation, on_delete=models.CASCADE, null=True, blank=True, related_name='screening_summary')
    
    hemoglobin_level = models.CharField(max_length=20) 
    blood_pressure = models.CharField(max_length=20)   
    blood_group = models.CharField(max_length=3, choices=BLOOD_GROUPS)
    transfusion_readiness = models.CharField(max_length=50, default="Eligible & Ready")
    

    counseling_protocol_note = models.TextField(
        default="Vitals normal and fit for donation. Sensitive infectious disease screening results are strictly protected under confidential medical counseling protocols."
    )
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Wellness Summary - {self.donor.name} ({self.created_at.date()})"
