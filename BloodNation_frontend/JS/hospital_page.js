const doctors = document.getElementById('doctorHos');
const donors = document.getElementById('donorHos');
const patients = document.getElementById('patientHos');
const bloodStocks = document.getElementById('bloodHos');
const bloodRequests = document.getElementById('requestHos');
const vanBox = document.getElementById('vanHos');
const heading = document.querySelector('h2');

const totalDoc = document.getElementById('totalDoc');
const totalDon = document.getElementById('totalDon');
const totalPat = document.getElementById('totalPat');
const totalReq = document.getElementById('totalReq');
const completeReq = document.getElementById('completeReq');
const leftReq = document.getElementById('leftReq');

document.getElementById('logoutHos')?.addEventListener('click', logoutUser);

let allDoctors = [];
let allDonors = [];
let allPatients = [];
let allBloodStocks = [];
let allBloodRequests = [];

const inputDoc = document.getElementById('inputDoc');
const inputDon = document.getElementById('inputDon');
const inputPat = document.getElementById('inputPat');
const inputBlood = document.getElementById('inputBlood');
const inputReq = document.getElementById('inputReq');


function renderDoctors(data) {
    if (Array.isArray(data) && data.length > 0) {
        doctors.innerHTML = data.map(doc => {
            const isActive = doc.user?.is_active;
            return `
            <h4>${doc.name}</h4>
            <div class="docDivOne">
                <div class="docDivTwo"><h5>Email</h5>${doc.email}</div>
                <div class="docDivTwo"><h5>Specialization</h5>${doc.specialization}</div>
                <div class="docDivTwo"><h5>License Number</h5>${doc.license_number}</div>
                <div class="docDivTwo"><h5>Blood Group</h5>${doc.current_blood_group || 'N/A'}</div> 
                <div class="docDivTwo"><h5>Approvement</h5>
                    ${isActive
                    ? `<span style="color: green; font-weight: bold;">Active / Accepted</span>`
                    : `<button class="acceptBtn" onclick="activateDoctor(${doc.user.id})">Accept</button>`
                }
                </div>
            </div>`}
        ).join('');
    } else {
        doctors.innerHTML = "<h4>No Doctor is registered yet</h4>";
    }
}

function renderDonors(data) {
    if (Array.isArray(data) && data.length > 0) {
        donors.innerHTML = data.map(don => `
            <h4>${don.name}</h4>
            <div class="donDivOne">
                <div class="donDivTwo"><h5>Email</h5>${don.email}</div>
                <div class="donDivTwo"><h5>City</h5>${don.city || 'Not Provided'}</div>
                <div class="donDivTwo"><h5>Last Donation Date</h5>${don.last_donation_date ? new Date(don.last_donation_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Never Donated'}</div>
                <div class="donDivTwo"><h5>Blood Group</h5>${don.blood_group}</div>
                <div class="donDivTwo"><h5>Disease History</h5>${don.disease_history || 'None'}</div>
                <div class="donDivTwo"><h5>Is Eligible</h5>${don.is_eligible ? 'Yes' : 'No'}</div>
            </div>`
        ).join('');
    } else {
        donors.innerHTML = "<h4>No Donor is registered yet</h4>";
    }
}

function renderPatients(data) {
    if (Array.isArray(data) && data.length > 0) {
        patients.innerHTML = data.map(pat => `
            <h4>${pat.name}</h4>
            <div class="patDivOne">
                <div class="patDivTwo"><h5>Email</h5>${pat.email}</div>
                <div class="patDivTwo"><h5>City</h5>${pat.city || 'Not Provided'}</div>
                <div class="patDivTwo"><h5>Blood Group Required</h5>${pat.blood_group_required}</div>
                <div class="patDivTwo"><h5>Disease History</h5>${pat.disease_history || 'None'}</div>
            </div>`
        ).join('');
    } else {
        patients.innerHTML = "<h4>No Patient is registered yet</h4>";
    }
}

function renderBloodStocks(data) {
    if (Array.isArray(data) && data.length > 0) {
        bloodStocks.innerHTML = data.map(blood => `
            <h4>${blood.blood_group}</h4>
            <div class="bloodDivOne">
                <div class="bloodDivTwo"><h5>Quantity Units</h5>${blood.quantity_in_units}</div>
                <div class="bloodDivTwo"><h5>Last Updated</h5>${new Date(blood.last_updated).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
            </div>`
        ).join('');
    } else {
        bloodStocks.innerHTML = "<h4>No Blood is registered yet</h4>";
    }
}

function renderBloodRequests(data) {
    if (Array.isArray(data) && data.length > 0) {
        bloodRequests.innerHTML = data.map(req => {
            const isPending = req.status === 'pending';
            return `
            <h4>${req.blood_group_required}</h4>
            <div class="reqDivOne">
                <div class="reqDivTwo"><h5>Units</h5>${req.units_required}</div>
                <div class="reqDivTwo"><h5>Patient Name</h5>${req.patient_details?.name || 'N/A'}</div>
                <div class="reqDivTwo"><h5>Assigned Doctor</h5>${req.doctor_details?.name || 'Not Assigned'}</div>
                <div class="reqDivTwo"><h5>Donor Name</h5>${req.donor_details?.name || 'Not Accepted Yet'}</div>
                <div class="reqDivTwo"><h5>Donation Location</h5>${req.donation_location.toUpperCase() || 'N/A'}</div>
                    ${isPending ? `
                        <div class="reqButtonTwo">
                            <button class="acceptBtn" onclick="acceptRequestByHospital(${req.id})">Accept Request</button>
                        </div>
                    ` : `<div class="reqDivTwo">
                            <h5>Request Status</h5><p>Accepted<p>
                        </div>`}</div>
            </div>`}
        ).join('');
    } else {
        bloodRequests.innerHTML = "<h4>No Blood Request is registered yet</h4>";
    }
}


inputDoc?.addEventListener('input', (e) => {
    let value = e.target.value.toLowerCase().trim();
    let filteredData = allDoctors.filter(doc =>
        doc.name?.toLowerCase().includes(value) ||
        doc.email?.toLowerCase().includes(value) ||
        doc.specialization?.toLowerCase().includes(value) ||
        doc.license_number?.toLowerCase().includes(value) ||
        doc.current_blood_group?.toLowerCase().includes(value)
    );
    renderDoctors(filteredData);
});

inputDon?.addEventListener('input', (e) => {
    let value = e.target.value.toLowerCase().trim();
    let filteredData = allDonors.filter(don => {
        let eligibleText = don.is_eligible ? 'yes' : 'no';
        return (
            don.name?.toLowerCase().includes(value) ||
            don.email?.toLowerCase().includes(value) ||
            don.city?.toLowerCase().includes(value) ||
            don.blood_group?.toLowerCase().includes(value) ||
            eligibleText.includes(value)
        );
    });
    renderDonors(filteredData);
});

inputPat?.addEventListener('input', (e) => {
    let value = e.target.value.toLowerCase().trim();
    let filteredData = allPatients.filter(pat =>
        pat.name?.toLowerCase().includes(value) ||
        pat.email?.toLowerCase().includes(value) ||
        pat.city?.toLowerCase().includes(value) ||
        pat.blood_group_required?.toLowerCase().includes(value)
    );
    renderPatients(filteredData);
});

inputBlood?.addEventListener('input', (e) => {
    let value = e.target.value.toLowerCase().trim();
    let filteredData = allBloodStocks.filter(blood => {
        let formattedDate = new Date(blood.last_updated)
            .toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
            .toLowerCase();
        return (
            blood.blood_group?.toLowerCase().includes(value) ||
            String(blood.quantity_in_units).includes(value) ||
            formattedDate.includes(value)
        );
    });
    renderBloodStocks(filteredData);
});

inputReq?.addEventListener('input', (e) => {
    let value = e.target.value.toLowerCase().trim();
    let filteredData = allBloodRequests.filter(req =>
        req.blood_group_required?.toLowerCase().includes(value) ||
        String(req.units_required).includes(value) ||
        req.patient?.name?.toLowerCase().includes(value) ||
        req.assigned_doctor?.name?.toLowerCase().includes(value) ||
        req.accepted_by_donor?.name?.toLowerCase().includes(value) ||
        req.donation_location?.toLowerCase().includes(value) ||
        req.status?.toLowerCase().includes(value)
    );
    renderBloodRequests(filteredData);
});


async function loadDashboard() {
    try {
        const response = await authFetch('/api/hospital/dashboard/', {
            method: "GET"
        });

        const result = await response.json();

        if (response.status === 200) {
            heading.textContent = `${result.name || result.hospital_name || 'Hospital'} Dashboard`;

            allDoctors = result.doctors || [];
            allDonors = result.donors || [];
            allPatients = result.patients || [];
            allBloodStocks = result.blood_stock || [];
            allBloodRequests = result.blood_request || result.blood_requests || [];


            if (totalDoc) totalDoc.textContent = allDoctors.length;
            if (totalDon) totalDon.textContent = allDonors.length;
            if (totalPat) totalPat.textContent = allPatients.length;
            if (totalReq) totalReq.textContent = allBloodRequests.length;
            if (completeReq) completeReq.textContent = allBloodRequests.filter(r => r.status === 'completed').length;
            if (leftReq) leftReq.textContent = allBloodRequests.filter(r => r.status !== 'completed').length;

            renderDoctors(allDoctors);
            renderDonors(allDonors);
            renderPatients(allPatients);
            renderBloodStocks(allBloodStocks);
            renderBloodRequests(allBloodRequests);
            renderVanBox(result.blood_requests);
        } else if (response.status === 401 || response.status === 403) {
            alert(result.message);
            logoutUser();
        }
    } catch (error) {
        console.log(error);
        alert("Connection lost with server");
    }
}


async function activateDoctor(doctorId) {
    try {
        const response = await authFetch(`/api/activate/doctor/${doctorId}/`, {
            method: "POST",
            headers: {
                'Content-Type': 'application/json'
            }
        });

        const result = await response.json();

        if (response.status === 200) {
            alert("Doctor activated successfully");
            loadDashboard();
        }
        else {
            alert("Failed to activate doctor");
        }
    }
    catch (error) {
        console.log(error);
        alert("Server error while connecting with doctor")
    }
}

async function acceptRequestByHospital(requestId) {
    try {
        const response = await authFetch(`/api/blood_request/${requestId}/approve/`, {
            method: "POST",
            headers: {
                'Content-Type': 'application/json'
            }
        });

        const result = await response.json();

        if (response.ok) {
            alert("Blood request accepted and scheduled!");
            loadDashboard();
        } else {
            alert(result.message || result.detail || "Failed to accept request");
        }
    } catch (error) {
        console.log(error);
        alert("Server error while accepting request");
    }
}

function renderVanBox(bloodRequests) {
    if (!vanBox) return;

    // Sirf wahi home requests filter karein jo donor ne accept kar li hain, van assign nahi hui hai, aur pool eligible hai
    const eligibleHomeReqs = (Array.isArray(bloodRequests) ? bloodRequests : []).filter(req =>
        req.donation_location === 'home' &&
        req.accepted_by_donor !== null &&
        req.assigned_van === null &&
        req.area_pool_status?.is_van_eligible === true
    );

    if (eligibleHomeReqs.length === 0) {
        vanBox.innerHTML = `<div class="van-empty-msg"><h4>No area is currently ready for Blood Mobile Van dispatch.</h4></div>`;
        return;
    }

    // Pincode ke hisaab se requests group karein (taaki ek pincode ke saare addresses ek saath dikhein)
    const groupedByPincode = {};
    eligibleHomeReqs.forEach(req => {
        const pin = req.donor_pincode || 'Unknown';
        if (!groupedByPincode[pin]) {
            groupedByPincode[pin] = [];
        }
        groupedByPincode[pin].push(req);
    });

    vanBox.innerHTML = Object.entries(groupedByPincode).map(([pincode, reqs]) => {
        const addressListHtml = reqs.map((r, index) => {
            const donorName = r.donor_details?.name || `Donor #${r.accepted_by_donor}`;
            const address = r.donor_home_address || r.donor_details?.address || 'Address not provided';
            return `
                <li>
                    <strong>${index + 1}. ${donorName}</strong> (${r.blood_group_required})<br>
                    <span>${address}</span>
                </li>
            `;
        }).join('');

        return `
            <div class="van-assign-card">
                <!-- Top H4 Heading -->
                <h4>Area Pincode: ${pincode} (${reqs.length} Home Requests Ready)</h4>

                <!-- Middle Split: Left Addresses & Right Form -->
                <div class="van-split-container">
                    <!-- Left Side: Address List -->
                    <div class="van-left-list">
                        <h5>Donor Pickup Addresses</h5>
                        <ul class="donor-address-list">
                            ${addressListHtml}
                        </ul>
                    </div>

                    <!-- Right Side: Van & Staff Form -->
                    <div class="van-right-form">
                        <h5>Assign Van & Medical Team</h5>
                        <div class="van-form-group">
                            <label for="vanNo_${pincode}">Blood Van Number *</label>
                            <input type="text" id="vanNo_${pincode}" placeholder="e.g. UP-65-BN-4021">
                        </div>
                        <div class="van-form-group">
                            <label for="vanDate_${pincode}">Dispatch Date & Time *</label>
                            <input type="datetime-local" id="vanDate_${pincode}">
                        </div>
<div class="van-form-group">
    <label for="vanDoc_${pincode}">Medical Officer Name & Phone *</label>
    <input type="text" id="vanDoc_${pincode}" placeholder="Name (e.g. Dr. Ankit Kumar)">
    <input type="tel" id="vanDocPhone_${pincode}" placeholder="Phone (e.g. 9876543210)">
</div>
<div class="van-form-group">
    <label for="vanNurse_${pincode}">Phlebotomist / Nurse Name & Phone</label>
    <input type="text" id="vanNurse_${pincode}" placeholder="Name (e.g. Priya Verma)">
    <input type="tel" id="vanNursePhone_${pincode}" placeholder="Phone (e.g. 9876543211)">
</div>
<div class="van-form-group">
    <label for="vanDriver_${pincode}">Van Driver Name & Phone</label>
    <input type="text" id="vanDriver_${pincode}" placeholder="Name (e.g. Rajesh Kumar)">
    <input type="tel" id="vanDriverPhone_${pincode}" placeholder="Phone (e.g. 9876543212)">
</div>

                    </div>
                </div>

                <!-- Bottom Centered Button -->
                <div class="van-bottom-center">
                    <button type="button" class="assign-van-btn" id="assignVanBtn_${pincode}" onclick="assignMobileVan('${pincode}')">
                        <i class="fa-solid fa-truck-medical"></i> Assign Blood Van
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

async function assignMobileVan(pincode) {
    const vanNumber = document.getElementById(`vanNo_${pincode}`)?.value.trim();
    const dispatchDate = document.getElementById(`vanDate_${pincode}`)?.value;

    const doctorName = document.getElementById(`vanDoc_${pincode}`)?.value.trim();
    const doctorPhone = document.getElementById(`vanDocPhone_${pincode}`)?.value.trim() || 'N/A';

    const nurseName = document.getElementById(`vanNurse_${pincode}`)?.value.trim();
    const nursePhone = document.getElementById(`vanNursePhone_${pincode}`)?.value.trim() || 'N/A';

    const driverName = document.getElementById(`vanDriver_${pincode}`)?.value.trim();
    const driverPhone = document.getElementById(`vanDriverPhone_${pincode}`)?.value.trim() || 'N/A';

    if (!vanNumber || !dispatchDate || !doctorName) {
        alert("Please enter Blood Van Number, Dispatch Date & Time, and Medical Officer Name.");
        return;
    }

    const staffDetails = [
        { name: doctorName, post: "Medical Officer", phone: doctorPhone }
    ];
    if (nurseName) staffDetails.push({ name: nurseName, post: "Senior Phlebotomist", phone: nursePhone });
    if (driverName) staffDetails.push({ name: driverName, post: "Van Driver & Support", phone: driverPhone });

    const btn = document.getElementById(`assignVanBtn_${pincode}`);
    if (btn) {
        btn.disabled = true;
        btn.textContent = "Assigning Van...";
    }

    try {
        const response = await authFetch('/api/mobile_van/assign/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                area_pincode: String(pincode),
                van_number: vanNumber,
                dispatch_date: new Date(dispatchDate).toISOString(),
                staff_details: staffDetails
            })
        });

        const result = await response.json();

        if (response.ok) {
            alert(result.message || "Blood Mobile Van assigned successfully!");
            loadDashboard(); // Hospital dashboard reload karein
        } else {
            alert(result.message || "Failed to assign Blood Van.");
        }
    } catch (error) {
        console.error(error);
        alert("Server error while assigning Blood Van.");
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = `<i class="fa-solid fa-truck-medical"></i> Assign Blood Van`;
        }
    }
}

loadDashboard();
