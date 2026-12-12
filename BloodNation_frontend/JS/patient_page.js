const profile = document.getElementById('profilePat');
const bloodStock = document.getElementById('bloodStockPat');
const myRequest = document.getElementById('requestPat');
const heading = document.querySelector('h2');

let allBloodStock = [];
let allMyRequest = [];

let pendingSelectionList = [];

function toggleHospital(hospitalId, bloodGroup, hospitalName) {
    hospitalId = Number(hospitalId);
    const selectedButton = document.getElementById(`selectButton${hospitalId}${bloodGroup}`);

    if (pendingSelectionList.length > 0 && pendingSelectionList[0].blood_group_required !== bloodGroup) {
        alert(`You have already selected ${pendingSelectionList[0].blood_group_required}, only one blood group can be selected`);
        return;
    }

    const index = pendingSelectionList.findIndex(item => item.hospital_id === hospitalId);

    if (index === -1) {
        if (pendingSelectionList.length >= 5) {
            alert("You can only selected maximum 5 hospitals at a time");
            return;
        }

        pendingSelectionList.push({
            hospital_id: hospitalId, hospital_name: hospitalName, blood_group_required: bloodGroup, delivery_date: '', isOpen: false
        });

        if (selectedButton) {
            selectedButton.innerText = 'Selected';
            selectedButton.classList.add('selected');
        }
    }
    else {
        pendingSelectionList.splice(index, 1);
        if (selectedButton) {
            selectedButton.innerText = 'Select';
            selectedButton.classList.remove('selected');
        }
    }

    renderBloodRequest(allMyRequest);
}


function toggleDateForm(hospitalId) {
    hospitalId = Number(hospitalId);
    pendingSelectionList.forEach(item => {
        if (item.hospital_id === hospitalId) {
            item.isOpen = !item.isOpen;
        }
        else {
            item.isOpen = false;
        }
    });
    renderBloodRequest(allMyRequest);
}


function saveHospitalDate(hospitalId) {
    hospitalId = Number(hospitalId);
    const dateInput = document.getElementById(`date-input-${hospitalId}`);
    if (!dateInput || !dateInput.value) {
        alert("Please select both Date and Time");
        return;
    }

    const item = pendingSelectionList.find(h => h.hospital_id === hospitalId);
    if (item) {
        item.delivery_date = dateInput.value;
        item.isOpen = false;
    }
    renderBloodRequest(allMyRequest);
}

async function sendBulkRequests() {
    const units = document.getElementById('bulkUnitsInput')?.value || 1;
    const reason = document.getElementById('bulkReasonInput')?.value || '';

    const payload = {
        hospital: pendingSelectionList.map(item => ({
            hospital_id: item.hospital_id,
            patient_delivery_date: new Date(item.delivery_date).toISOString()
        })),
        blood_group_required: pendingSelectionList[0].blood_group_required,
        units_required: parseInt(units),
        reason: reason
    };

    try {
        const response = await authFetch('/api/blood_request/bulk/', {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        });

        const result = await response.json();

        if (response.status === 201) {
            alert("Request send successfully to registerd hospital");
            pendingSelectionList = [];
            loadDashboard();
        }
        else {
            alert(result.message);
        }
    }
    catch (error) {
        console.log(error);
        alert("Failed to send requests");
    }
}

document.getElementById('logoutPat').addEventListener('click', logoutUser);

const inputBlood = document.getElementById('inputBlood');
const inputReq = document.getElementById('inputReq');


inputBlood.addEventListener('input', (e) => {
    let value = e.target.value.toLowerCase().trim();
    let filteredData = allBloodStock.filter(stock => {
        return (
            stock.blood_group?.toLowerCase().includes(value) ||
            String(stock.quantity_in_units).includes(value) ||
            stock.hospital_details?.name?.toLowerCase().includes(value) ||
            String(stock.hospital_details?.contact_number).includes(value) ||
            stock.hospital_details?.address?.toLowerCase().includes(value)
        )
    });
    renderBloodStock(filteredData);
})

inputReq.addEventListener('input', (e) => {
    value = e.target.value.toLowerCase().trim();
    let filteredData = allMyRequest.filter(req => {
        return (
            req.blood_group_required.toLowerCase().includes(value) ||
            String(req.units_required).includes(value) ||
            req.patient_name?.name?.toLowerCase().includes(value) ||
            req.hospital_details?.name?.toLowerCase().includes(value) ||
            req.accepted_by_donor?.name?.toLowerCase().includes(value) ||
            req.donation_location.toLowerCase().includes(value) ||
            req.status.toLowerCase().includes(value)
        )
    });
    renderBloodRequest(filteredData);
})


function renderBloodStock(data) {
    if (Array.isArray(data) && data.length > 0) {
        bloodStock.innerHTML = data.map(blood => {
            const hospitalId = blood.hospital_details?.id || blood.hospital?.id || blood.hospital;
            const hospitalName = (blood.hospital_details?.name || blood.hospital?.name || 'Hospital').replace(/'/g, "\\'");
            const isSelected = pendingSelectionList.some(item => item.hospital_id === hospitalId);

            return `
                    <h4>${blood.blood_group}</h4>
                    <div class="bloodDivOne"> 
            <div class="bloodDivTwo"><h5>Units</h5>${blood.quantity_in_units}</div>
            <div class="bloodDivTwo"><h5>Hospital</h5>${blood.hospital_details?.name || blood.hospital?.name || blood.hospital || 'N/A'}</div>
            <div class="bloodDivTwo"><h5>Contact</h5>${blood.hospital_details?.contact_number || blood.hospital?.contact_number || 'N/A'}</div>
            <div class="bloodDivTwo"><h5>Address</h5>${blood.hospital_details?.address || blood.hospital?.address || 'N/A'}</div>
                    <div class="selectButtonDiv"><button 
                        class="selectButton selectButtonDiv ${isSelected ? 'selected' : ''}" 
                        id="selectButton${hospitalId}${blood.blood_group}"
                        onclick="toggleHospital(${hospitalId}, '${blood.blood_group}', '${hospitalName}')">
                        ${isSelected ? 'Selected' : 'Select'}
                    </button>
                    </div>
            </div>`
        }).join('');
    } else {
        bloodStock.innerHTML = "<h4>No stock is available</h4>";
    }
}

function renderBloodRequest(data) {
    let html = '';
    if (pendingSelectionList.length > 0) {
        html += `<h3 class="headingTop">${pendingSelectionList[0].blood_group_required}</h3>`;
        html += `<div class="draftWrapper">`;
        html += `<div class="upperDraftWrapper">`;
        pendingSelectionList.forEach(item => {
            const safeName = item.hospital_name.replace(/'/g, "\\'");
            const dateDisplay = item.delivery_date ? `${new Date(item.delivery_date).toLocaleString()}` : `Click hospital name to set Date & Time`;
            const isPaid = req.payment_status === 'paid' || req.payment_method !== null;
            const qrImageUrl = `https://qrserver.com{req.qr_token}`;
            html += `
                <div class="draft-row">
                <button type="button" class="remove-draft-btn" onclick="toggleHospital(${item.hospital_id}, '${item.blood_group_required}', '${safeName}')">✕</button>
                    <div class="draft-hospital-info" onclick="toggleDateForm(${item.hospital_id})">
                        <h5>${item.hospital_name}</h5>
                        <span class="date-status ${item.delivery_date ? 'date-done' : 'date-pending'}">${dateDisplay}</span>
                    </div>

                    ${item.isOpen ?
                    `
                        <div class="side-date-form">
                            <input type="datetime-local" id="date-input-${item.hospital_id}" value="${item.delivery_date}">
                            <button type="button" class="save-date-btn" onclick="saveHospitalDate(${item.hospital_id})">Save</button>
                        </div>` : ''}
                </div>
            `;
        });

        html += `</div>`;

        const allDatesFilled = pendingSelectionList.every(item => item.delivery_date !== '');
        if (allDatesFilled) {
            html += `
                <div class="sendBulkBar">
                    <div class="bulkDiv">
                        <h5>Units Required</h5>
                        <input type="number" id="bulkUnitsInput" value="1" min="1">
                    </div>
                    <div class="bulkDiv">
                        <h5>Reason (Optional)</h5>
                        <input type="text" id="bulkReasonInput" placeholder="e.g. Surgery">
                    </div>
                    <div class="bulkButton">
                    <button type="button" id="sendBulkRequestBtn" onclick="sendBulkRequests()">
                        Send Request
                    </button>
                    </div>
                </div>
            `;
        }

        html += `</div>`;
    }

    const visibleRequests = Array.isArray(data) ? data.filter(req => req.status !== 'cancelled') : [];

    if (visibleRequests.length > 0) {
        html += visibleRequests.map(req => {
            const isAccepted = req.status === 'scheduled';
            const isPaid = req.payment_status === 'paid' || (req.payment_method !== null && req.payment_method !== '');
            const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${req.qr_token}`;
            const hospName = req.hospital_details?.name || req.hospital?.name || 'N/A';
            const scheduledDate = req.patient_delivery_date ? new Date(req.patient_delivery_date).toLocaleString() : 'Not Set';

            return `
        <div class="reqCardWrapper ${isAccepted ? 'accepted-clickable' : ''}" 
             ${isAccepted ? `onclick="window.location.href='payment.html?request_id=${req.id}'"` : ''}>
            <h4>${hospName}</h4>
            <div class="reqDivOne">
            <div class="reqDivTwo"><h5>Blood</h5>${req.blood_group_required}</div>
            <div class="reqDivTwo"><h5>Units</h5>${req.units_required}</div>
            <div class="reqDivTwo"><h5>Delivery Date</h5>${scheduledDate}</div>
            <div class="reqDivTwo"><h5>Payment</h5>${req.payment_status ? req.payment_status.toUpperCase() : 'UNPAID'}</div>
            <div class="reqDivTwo"><h5>Request Status</h5>${req.status?.toLowerCase() === 'pending' ? 'Pending' : 'Accepted'}</div>
            <div class="reqDivTwo"><h5>Hospital Phone</h5>${req.hospital_details?.contact_number || 'N/A'}</div>
            <div class="reqDivTwo"><h5>Hospital Address</h5>${req.hospital_details?.address || 'N/A'}</div>
            <div class="reqDivTwo"><h5>Donation Location</h5>${req.donation_location?.toLowerCase() === 'hospital' ? 'Hospital' : 'Home'}</div>
            <div class="reqDivTwo"><h5>Payment Mode</h5>${isAccepted ? `<div class="pay-banner">Accepted! Click here to choose Online/Cash Payment</div>` : 'Not Allowed'}</div>
            <div class="reqDivTwo"><h5>Donor Name</h5>${req.donor_details?.name || req.accepted_by_donor?.name || 'None'}</div>
            </div>
            <div class="qrDivOne">
            <div class="qrDivTwo">
    <h3 class="headingBottom">QR Code</h3>
    ${isPaid ? `<div class="qr-box">
               <img src="${qrImageUrl}" alt="Blood Request QR Code" id="qr-image">
               <h4>Show this QR at Hospital or Click</h4>
               </div>`
                    : (isAccepted ? `<div class="pay-banner">Accepted! Click here for Payment</div>` : 'Waiting for Hospital Approval')}
            </div>
            </div>`;
        }).join('');
    } else {
        myRequest.innerHTML = "<h4>No request is registered yet</h4>";
    }
    myRequest.innerHTML = html;
}



async function loadDashboard() {
    try {
        const response = await authFetch('/api/patient/dashboard/', {
            method: "GET",
        });

        const result = await response.json();

        if (response.status == 200) {
            heading.textContent = `${result.profile.name} Dashboard`;
            const pro = Array.isArray(result.profile) ? result.profile[0] : result.profile;
            if (pro) {
                profile.innerHTML = `
                 <h4>${pro.name}</h4>
                    <div class="proDivOne">
                    <div class="proDivTwo"><h5>Email</h5>${pro.email || 'N/A'}</div>
                    <div class="proDivTwo"><h5>Address</h5>${pro.city || 'Not Provided'}</div>
                    <div class="proDivTwo"><h5>Blood Group</h5>${pro.blood_group_required}</div>
                    <div class="proDivTwo"><h5>Admit Hospital</h5>${pro.current_hospital?.name || pro.hospital_details?.name || 'None'}</div> 
                    <div class="proDivTwo"><h5>Disease History</h5>${pro.disease_history || 'None'}</div> 
                    </div>`
            }

            allBloodStock = result.hospital_blood_stock;
            allMyRequest = result.my_requests;


            renderBloodStock(allBloodStock);
            renderBloodRequest(allMyRequest);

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

loadDashboard(); // When page starts to load fetch the data







