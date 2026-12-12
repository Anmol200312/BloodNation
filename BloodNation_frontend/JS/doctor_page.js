const profile = document.getElementById('profileDoc');
const bloodStock = document.getElementById('bloodStockDoc');
const bloodRequest = document.getElementById('requestDoc');
const handleRequest = document.getElementById('handleReqDoc');
const title = document.querySelector('h2');


let allBloodStock = [];
let allBloodRequest = [];
let allHandleRequest = [];


document.getElementById('logoutDoc').addEventListener('click', logoutUser);

const inputStock = document.getElementById('inputStock');
const inputReq = document.getElementById('inputReq');
const inputHand = document.getElementById('inputHand');

inputStock.addEventListener('input', (e) => {
    let value = e.target.value.toLowerCase().trim();
    let filteredData = allBloodStock.filter(stock => {
        let formattedDate = new Date(stock.last_updated).toLocaleDateString('en-IN', { 'day': 'numeric', month: 'short', 'year': 'numeric' })
        return (
            stock.blood_group?.toLowerCase().includes(value) ||
            String(stock.quantity_in_units).includes(value) ||
            formattedDate.toLowerCase().includes(value)
        )
    });
    renderBloodStock(filteredData);
})

inputReq.addEventListener('input', (e) => {
    value = e.target.value.toLowerCase().trim();
    let filteredData = allBloodRequest.filter(req => {
        return (
            req.blood_group_required.toLowerCase().includes(value) ||
            String(req.units_required).includes(value) ||
            req.patient_details?._name.toLowerCase().includes(value) ||
            req.donor_details?.name.toLowerCase().includes(value) ||
            req.donation_location.toLowerCase().includes(value)
        )
    });
    renderBloodRequest(filteredData);
})

inputHand?.addEventListener('input', (e) => {
    let value = e.target.value.toLowerCase().trim();
    let filteredData = allHandleRequest.filter(hand => {
        let statusText = hand.status?.toLowerCase() === 'completed' ? 'completed donation done' : 'pending not completed yet';
        return (
            hand.blood_group_required?.toLowerCase().includes(value) ||
            hand.patient_details?.name?.toLowerCase().includes(value) ||
            hand.patient_details?.disease_history?.toLowerCase().includes(value) ||
            hand.donor_details?.name?.toLowerCase().includes(value) ||
            hand.donor_details?.disease_history?.toLowerCase().includes(value) ||
            String(hand.units_required).includes(value) ||
            statusText.includes(value)
        );
    });
    renderHandleRequest(filteredData);
});



function renderBloodStock(data) {
    if (Array.isArray(data) && data.length > 0) {
        bloodStock.innerHTML = data.map(blood => `
                    <h4>${blood.blood_group}</h4>
                    <div class="bloodDivOne">
                    <div class="bloodDivTwo"><h5>Quantity Units</h5>${blood.quantity_in_units}</div>
                    <div class="bloodDivTwo"><h5>Last Updated</h5>${new Date(blood.last_updated).toLocaleDateString('en-IN', { 'day': 'numeric', month: 'short', 'year': 'numeric' })}</div>
                    </div>`
        ).join('');
    } else {
        bloodStock.innerHTML = "<h4>No blood is registered yet</h4>";
    }
}

function renderBloodRequest(data) {
    if (Array.isArray(data) && data.length > 0) {
        bloodRequest.innerHTML = data.map(req => {
            const deliveryDate = req.patient_delivery_date
                ? new Date(req.patient_delivery_date).toLocaleString('en-IN')
                : 'Not Set';

            return `
            <h4>${req.blood_group_required}</h4>
            <div class="reqDivOne">
                <div class="reqDivTwo"><h5>Units</h5>${req.units_required}</div>
                <div class="reqDivTwo"><h5>Patient Name</h5>${req.patient_details?.name || 'N/A'}</div>
                <div class="reqDivTwo"><h5>Delivery Date</h5>${deliveryDate}</div>
                <div class="reqDivTwo"><h5>Donor Name</h5>${req.donor_details?.name || 'Not Accepted Yet'}</div>
                <div class="reqDivTwo"><h5>Emergency Reason</h5>${req.reason && req.reason.trim() !== '' ? req.reason : 'Not Specified'}</div>
                <div class="reqDivTwo"><h5>Donation Location</h5>${req.donation_location?.toLowerCase() === 'hospital' ? 'Hospital' : 'Home'}</div>
                <div class="reqDivTwo"><h5>Status</h5>${req.status}</div>
                ${!req.assigned_doctor ? `
                    <div class="reqDivTwo">
                        <h5>Action</h5>
                        <button class="acceptBtn" onclick="acceptRequestByDoctor(${req.id})">Accept & Handle</button>
                    </div>
                ` : `<div class="reqDivTwo"><h5>Handled By</h5>${req.doctor_details?.name || 'Assigned'}</div>`}
            </div>`;
        }).join('');
    } else {
        bloodRequest.innerHTML = "<h4>No request is registered yet</h4>";
    }
}

function renderHandleRequest(data) {
    if (Array.isArray(data) && data.length > 0) {
        handleRequest.innerHTML = data.map(hand => {
            // Delivery Date formatting
            const deliveryDate = hand.patient_delivery_date
                ? new Date(hand.patient_delivery_date).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
                : 'Not Set';

            const donationStatus = hand.status?.toLowerCase() === 'completed'
                ? '<span style="color: green; font-weight: bold;">Donation Done</span>'
                : '<span style="color: orange; font-weight: bold;">Not Completed Yet</span>';

            return `
            <h4>${hand.patient_details?.name || 'Patient'}</h4>
            <div class="handDivOne">
                <div class="handDivTwo"><h5>Patient Name</h5>${hand.patient_details?.name || 'N/A'}</div>
                <div class="handDivTwo"><h5>Patient Disease History</h5>${hand.patient_details?.disease_history || 'None'}</div>
                <div class="handDivTwo"><h5>Required Blood Group</h5>${hand.blood_group_required}</div>
                <div class="handDivTwo"><h5>Required Units</h5>${hand.units_required}</div>
                <div class="handDivTwo"><h5>Delivery Date</h5>${deliveryDate}</div>
                <div class="handDivTwo"><h5>Accepted Donor</h5>${hand.donor_details?.name || 'Not Accepted Yet'}</div>
                <div class="handDivTwo"><h5>Donor Disease History</h5>${hand.donor_details ? (hand.donor_details.disease_history || 'None') : 'N/A'}</div>
                <div class="handDivTwo"><h5>Donation Status</h5>${donationStatus}</div> 
            </div>`;
        }).join('');
    } else {
        handleRequest.innerHTML = "<h4>No requests is handled yet</h4>";
    }
}





async function loadDashboard() {
    try {
        const response = await authFetch('/api/doctor/dashboard/', {
            method: "GET",
        });

        const result = await response.json();

        if (response.status == 200) {
            title.textContent = `${result.profile.name} Dashboard`;
            const pro = Array.isArray(result.profile) ? result.profile[0] : result.profile;
            if (pro) {
                profile.innerHTML = `
                    <h4>${pro.name}</h4>
                    <div class="proDivOne">
                    <div class="proDivTwo"><h5>Email</h5>${pro.email}</div>
                    <div class="proDivTwo"><h5>Specialization</h5>${pro.specialization}</div>
                    <div class="proDivTwo"><h5>Lisence Number</h5>${pro.license_number}</div>
                    <div class="proDivTwo"><h5>Hospital</h5>${pro.hospital_details?.name}</div> 
                    </div>`
                    ;
            } else {
                profile.innerHTML = "<h4>Your profile is not registered yet</h4>";
            }

            allBloodRequest = result.hospital_requests;
            allBloodStock = result.hospital_blood_stock;
            allHandleRequest = result.my_handled_requests;

            renderBloodStock(allBloodStock);
            renderBloodRequest(allBloodRequest);
            renderHandleRequest(allHandleRequest);

        }

        else if (response.status === 401 || response.status == 403) {
            alert(result.message);
            // logoutUser();
        }
    }

    catch (error) {
        console.log(error);
        alert("Connection lost with server");
    }
}

async function acceptRequestByDoctor(requestId) {
    try {
        const response = await authFetch(`/api/blood_request/${requestId}/approve/`, {
            method: "POST",
            headers: {
                'Content-Type': 'application/json'
            }
        });

        const result = await response.json();

        if (response.ok) {
            alert("Request accepted and assigned to you!");
            loadDashboard(); // Dashboard dubara load karein taaki request 'Request Handling Stats' mein dikhne lage
        } else {
            alert(result.message || result.detail || "Failed to accept request");
        }
    } catch (error) {
        console.log(error);
        alert("Server error while accepting request");
    }
}


loadDashboard(); // When page starts to load fetch the data







