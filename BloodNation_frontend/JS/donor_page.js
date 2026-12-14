const profile = document.getElementById('profileDon');
const wellnessBox = document.getElementById('wellnessDon');
const matchRequest = document.getElementById('matchDon');
const myDonation = document.getElementById('donationDon');
const heading = document.querySelector('h2');

const modeBox = document.getElementById('modeDon');
const homeVanBox = document.getElementById('homeVanDon');
const qrSlipBox = document.getElementById('qrSlipDon');

let selectedRequestId = null;
let selectedDonationMode = 'hospital';
let activeAcceptedDonationId = null;


let donorProfileData = null;
let allMatchRequest = [];
let allDonation = [];
let allWellnessSummaries = [];

document.getElementById('logoutDon')?.addEventListener('click', logoutUser);

const inputMatch = document.getElementById('inputMatch');
const inputDon = document.getElementById('inputDon');


function renderWellnessSummaries(summaries) {
    if (!wellnessBox) return;
    if (Array.isArray(summaries) && summaries.length > 0) {
        wellnessBox.innerHTML = summaries.map(item => `
            <div class="testDivOne">
                <div class="testDivTwo"><h5>Blood Group</h5>${item.blood_group}</div>
                <div class="testDivTwo"><h5>Hemoglobin</h5>${item.hemoglobin_level}</div>
                <div class="testDivTwo"><h5>Blood Pressure</h5>${item.blood_pressure}</div>
                <div class="testDivTwo"><h5>Transfusion Readiness</h5><span class="readiness-badge">${item.transfusion_readiness}</span></div>
                <div class="testDivTwo"><h5>Screened Date</h5>${new Date(item.created_at).toLocaleDateString('en-IN')}</div>
                <div class="testDivTwo" id="protocol"><h5>Confidentiality Protocol</h5><p>${item.counseling_protocol_note}</p></div>
            </div>
        `).join('');
    } else {
        wellnessBox.innerHTML = `
            <div class="testDivOne">
                <h4>
                    Our testform provides donors with a Digital Wellness & Screening Summary (Hemoglobin, BP, Blood Group, and Transfusion Readiness) after donation to encourage repeat donations, while strictly protecting sensitive infectious disease results through confidential medical counseling protocols
                </h4>
            </div>
        `;
    }
}

function selectRequestForDonation(requestId) {
    selectedRequestId = requestId;
    renderMatchRequest(allMatchRequest);
    renderDonationMode();
    renderHomeVanSection();
    modeBox?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function selectAcceptedDonation(donationId) {
    activeAcceptedDonationId = donationId;
    renderMyDonation(allDonation);
    renderHomeVanSection();
    renderQrAndSlipSection();
    qrSlipBox?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}


// 2. Render Matched Requests
function renderMatchRequest(data) {
    if (!matchRequest) return;

    const selectHeader = matchRequest.previousElementSibling;
    const sectionDivider = matchRequest.nextElementSibling;

    if (!Array.isArray(allMatchRequest) || allMatchRequest.length === 0) {
        matchRequest.style.display = 'none';
        if (selectHeader) selectHeader.style.display = 'none';
        if (sectionDivider && sectionDivider.tagName === 'HR') sectionDivider.style.display = 'none';
        return;
    }

    matchRequest.style.display = '';
    if (selectHeader) selectHeader.style.display = '';
    if (sectionDivider && sectionDivider.tagName === 'HR') sectionDivider.style.display = '';

    if (Array.isArray(data) && data.length > 0) {
        matchRequest.innerHTML = data.map(match => {
            const hospitalName = match.hospital_details?.name || match.hospital?.name || 'N/A';
            const hospitalCity = match.hospital_details?.city || '';
            const patientName = match.patient_details?.name || match.patient?.name || 'N/A';
            const isSelected = String(selectedRequestId) === String(match.id);
            return `
                <h4>${match.blood_group_required}</h4>
                <div class="reqDivOne ${isSelected ? 'selected-request' : ''}">
                    <div class="reqDivTwo"><h5>Units</h5>${match.units_required}</div>
                    <div class="reqDivTwo"><h5>Patient Name</h5>${patientName}</div>
                    <div class="reqDivTwo"><h5>Hospital</h5>${hospitalName} ${hospitalCity ? `(${hospitalCity})` : ''}</div>
                    <div class="reqDivTwo"><h5>Status</h5>${match.status}</div>
                    <div class="reqDivTwo"><h5>Reason</h5>${match.reason || 'Emergency'}</div>
                    <div class="reqButtonTwo">
                        <button type="button" class="accept-req-btn" onclick="selectRequestForDonation(${match.id})">
                            ${isSelected ? 'Selected for Donation' : 'Select to Donate'}
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    } else {
        matchRequest.innerHTML = "<h4>No matching request matches your filter</h4>";
    }
}


function renderMyDonation(data) {
    if (Array.isArray(data) && data.length > 0) {
        if (!activeAcceptedDonationId) {
            activeAcceptedDonationId = data[0].id;
        }
        myDonation.innerHTML = data.map(my => {
            const hospitalName = my.hospital_details?.name || my.hospital?.name || 'N/A';
            const hospitalContact = my.hospital_details?.contact_number || 'N/A';
            const patientName = my.patient_details?.name || my.patient?.name || 'N/A';
            const doctorName = my.doctor_details?.name || 'Not Assigned Yet';
            const appDate = my.donor_appointment_date
                ? new Date(my.donor_appointment_date).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
                : 'Waiting for Schedule';
            const isActive = String(activeAcceptedDonationId) === String(my.id);
            const isEligible = donorProfileData?.is_eligible ?? true;
            let eligibilityStatus = isEligible ? 'Eligible to Donate' : 'Not Eligible (Cooldown Active)';

            if (my.status === 'completed') {
                const nextDate = my.donor_appointment_date ? new Date(my.donor_appointment_date) : new Date();
                nextDate.setDate(nextDate.getDate() + 90);
                eligibilityStatus = `Next Eligible: ${nextDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`;
            }

            let donationResult = 'Pending / In Progress';
            if (my.status === 'completed') {
                donationResult = 'Successful (Blood Donated)';
            } else if (my.status === 'cancelled' || my.status === 'rejected') {
                donationResult = 'Unsuccessful / Cancelled';
            } else if (my.status === 'scheduled') {
                donationResult = 'Scheduled (Awaiting Donation)';
            }

            return `
                <h4>${my.blood_group_required}</h4>
                <div class="myDivOne ${isActive ? 'active-donation-card' : ''}">
                    <div class="myDivTwo"><h5>Units</h5>${my.units_required}</div>
                    <div class="myDivTwo"><h5>Hospital</h5>${hospitalName}</div>
                    <div class="myDivTwo"><h5>Hospital Contact</h5>${hospitalContact}</div>
                    <div class="myDivTwo"><h5>Patient Name</h5>${patientName}</div>
                    <div class="myDivTwo"><h5>Assigned Doctor</h5>${doctorName}</div>
                    <div class="myDivTwo"><h5>Donation Mode</h5>${my.donation_location === 'home' ? 'Home Collection (Mobile Van)' : 'At Hospital'}</div>
                    <div class="myDivTwo"><h5>Appointment Date</h5>${appDate}</div>
                    <div class="myDivTwo"><h5>Status</h5>${my.status.toUpperCase()}</div>
                    <div class="myDivTwo"><h5>Eligibility</h5>${eligibilityStatus}</div>
                    <div class="myDivTwo"><h5>Donation Result</h5>${donationResult}</div>
                </div>
            `;
        }).join('');
    } else {
        myDonation.innerHTML = `<h4>No donation is registered yet</h4>`;
    }
}


function renderDonationMode() {
    if (!modeBox) return;

    const sectionHeading = modeBox.previousElementSibling;
    const sectionDivider = modeBox.nextElementSibling;


    const hasActiveDonation = allDonation.some(d => d.status === 'approved' || d.status === 'scheduled');
    const hasNoRequestsToAccept = !Array.isArray(allMatchRequest) || allMatchRequest.length === 0;

    if (hasActiveDonation || hasNoRequestsToAccept) {
        modeBox.style.display = 'none';
        if (sectionHeading) sectionHeading.style.display = 'none';
        if (sectionDivider && sectionDivider.tagName === 'HR') sectionDivider.style.display = 'none';
        return;
    }

    if (hasActiveDonation) {
        modeBox.style.display = 'none';
        if (sectionHeading) sectionHeading.style.display = 'none';
        if (sectionDivider && sectionDivider.tagName === 'HR') sectionDivider.style.display = 'none';
        return;
    }

    modeBox.style.display = '';
    if (sectionHeading) sectionHeading.style.display = '';
    if (sectionDivider && sectionDivider.tagName === 'HR') sectionDivider.style.display = '';

    const selectedReq = allMatchRequest.find(r => String(r.id) === String(selectedRequestId));
    const reqInfoText = selectedReq
        ? `Selected Request: <strong>#${selectedReq.id} (${selectedReq.blood_group_required} — ${selectedReq.hospital_details?.name || 'Hospital'})</strong>`
        : `<h4>Select any request from Matched Requests above, then choose your donation mode</h4>`;

    const homeInputsHtml = (selectedDonationMode === 'home')
        ? `
        <div class="home-inputs-box">
            <div class="clinical-notice">
                Blood donation cannot be performed inside a house. Blood Mobile Van will arrive outside your residence only when a min of 5 home donation requests are pooled in your area pincode.
            </div>
            <div class="modeInputDiv">
                <div class="mode-input-row">
                    <label for="inlineDonorPincode">Area Pincode (Required)</label>
                    <input type="text" id="inlineDonorPincode" placeholder="e.g. 230135">
                </div>
                <div class="mode-input-row" id="modeInputTwo">
                    <label for="inlineDonorAddress">Pickup Address</label>
                    <input type="text" id="inlineDonorAddress" placeholder="Enter your full address" value="${donorProfileData?.address || ''}">
                </div>
            </div>
        </div>`
        : '';

    modeBox.innerHTML = `
        <div class="modeDivOne">
            <div class="selected-req-label">${reqInfoText}</div>
            <div class="mode-btn-group">
                <div class="modeDivTwo">
                    <button type="button" class="mode-btn ${selectedDonationMode === 'hospital' ? 'active' : ''}" onclick="switchDonationMode('hospital')">
                        <i class="fa-solid fa-hospital"></i> At Hospital
                    </button>
                </div>
                <div class="modeDivTwo">
                    <button type="button" class="mode-btn ${selectedDonationMode === 'home' ? 'active' : ''}" onclick="switchDonationMode('home')">
                        <i class="fa-solid fa-truck-medical"></i> Home Collection (Mobile Van)
                    </button>
                </div>
            </div>
            ${homeInputsHtml}
            ${selectedDonationMode ? `
                <div class="mode-submit-row">
                    <div class="modeDivTwo" id="confirmButtonDiv">
                        <button type="button" id="confirmAcceptBtn" class="confirm-donation-btn" onclick="submitAcceptDonation()">
                            Confirm & Generate Appointment QR
                        </button>
                    </div>
                </div>
            ` : ''}
        </div>
    `;
}



function switchDonationMode(mode) {
    selectedDonationMode = mode;
    renderDonationMode();
    renderHomeVanSection();
}

function renderHomeVanSection() {
    if (!homeVanBox) return;

    const activeDon = allDonation.find(d => String(d.id) === String(activeAcceptedDonationId));
    const isHomeModeActive = (activeDon && activeDon.donation_location === 'home') || selectedDonationMode === 'home';

    const sectionHeading = homeVanBox.previousElementSibling;
    const sectionDivider = homeVanBox.nextElementSibling;

    if (!isHomeModeActive) {
        homeVanBox.style.display = 'none';
        if (sectionHeading) sectionHeading.style.display = 'none';
        if (sectionDivider && sectionDivider.tagName === 'HR') sectionDivider.style.display = 'none';
        return;
    }

    if (activeDon && activeDon.donation_location === 'home') {

        homeVanBox.style.display = '';
        if (sectionHeading) sectionHeading.style.display = '';
        if (sectionDivider && sectionDivider.tagName === 'HR') sectionDivider.style.display = '';

        const van = activeDon.assigned_van_details;
        const pool = activeDon.area_pool_status;

        if (van) {
            const staffHtml = (van.staff_details && van.staff_details.length > 0)
                ? van.staff_details.map(st => `
        <li>
            <strong style="color:blue;">${st.name}</strong> — ${st.post} 
            ${st.phone && st.phone !== 'N/A' ? `<a href="tel:${st.phone}" style="color: #f8a5c2;text-decoration:none;"> Mob:${st.phone}</a>` : ''}
        </li>
    `).join('')
                : '<li>Medical Officer & Phlebotomist Assigned</li>';


            const isArrived = van.tracking_status === 'arrived';
            const isCompleted = van.tracking_status === 'completed';

            let statusLabel = van.tracking_status.replace('_', ' ').toUpperCase();
            let etaText = `Estimated Arrival: <strong>${van.estimated_arrival_minutes || 20} mins</strong>`;

            if (isArrived) {
                statusLabel = 'VAN ARRIVED AT LOCATION';
                etaText = `<span class="van-arrived-highlight">🚐 Van has arrived outside your residence! Please carry your Appointment QR.</span>`;
            } else if (isCompleted) {
                statusLabel = 'COLLECTION COMPLETED';
                etaText = `Blood collection completed successfully.`;
            }

            homeVanBox.innerHTML = `
                    <h4 style="font-size:larger;">Request #${activeDon.id}</h4>
                    <h4 style="margin-top:5px;color:blue;font-size:larger;"><i class="fa-solid fa-truck-medical"></i> Blood Mobile Van Assigned</h4>
                    <div class="locationDivTop">
                    <div class="locationDivOne">
                    <div class="locationDivTwo">
                        <h5>Van Number</h5> ${van.van_number}
                    </div>
                    <div class="locationDivTwo"><h5>Area Pincode</h5> ${van.area_pincode}</div>
                    <div class="locationDivTwo">
                        <h5>Van Status</h5> <span class="van-status-pill ${van.tracking_status}">${statusLabel}</span>
                    </div>

                    <div class="locationDivTwo">
                        <h5>Arrival Info</h5> ${etaText}
                    </div>
                    </div>
                    <div class="vanDivOne">
                        <div class="assignedDiv"><h4 style="color:rgb(121, 21, 21);margin-bottom:5px;">Assigned Van Staff & Posts</h4><ul class="van-staff-list">${staffHtml}</ul></div>

                        <!-- Single Live Location Tracking Button -->
                        ${!isCompleted ? `
                            <div class="van-track-action">
                                <a href="track_van.html?van_id=${van.id}&request_id=${activeDon.id}" class="track-van-link">
                                    <i class="fa-solid fa-location-crosshairs"></i> Track Van Live Location
                                </a>
                            </div>
                        ` : ''}
                    </div>
                </div>
            `;
            return;
        } else if (pool) {
            homeVanBox.innerHTML = `
                <div class="van-pool-box">
                    <h4><i class="fa-solid fa-truck-medical"></i> Home Van Pool Status (Pincode: ${pool.pincode})</h4>
                    <h4 style="margin-top:15px;color:blue;">Area Pool Count: ${pool.current_count} / ${pool.required_min} minimum requests</h4>
                    <h4 style="color:white;margin-top:3px;">${pool.safety_notice}</h4>
                </div>
            `;
            return;
        }
    }

    homeVanBox.innerHTML = `
        <div class="van-info-empty">
            <h4 style="color:blue;">For Home Collection, a sterile Blood Mobile Van with medical staff arrives outside your residence once a minimum of 5 home donation requests are pooled in your area pincode (blood donation cannot be done inside a house</h4>
        </div>
    `;
}


// Section 7: Appointment QR & PDF Slip
function renderQrAndSlipSection() {
    if (!qrSlipBox) return;

    const activeDon = allDonation.find(d => String(d.id) === String(activeAcceptedDonationId));

    if (activeDon && activeDon.donor_qr_token) {
        const qrToken = activeDon.donor_qr_token;
        const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(qrToken)}`;


        qrSlipBox.innerHTML = `
            <div class="qrDivOne">
            <div class="donor-qr-section">
            <h4>Request #${activeDon.id}</h4>
                <img src="${qrApiUrl}" id="donorQrImg_${activeDon.id}" crossorigin="anonymous" alt="Donor Appointment QR" class="donor-qr-img">
                    <h4 class="qr-token-text">Token ${qrToken}</h4>
                </div>
                <div class="donor-qr-button">
                    <button type="button" class="downloadSlipBtn" onclick="downloadDonorAppointmentPDF(${activeDon.id})">
                        Download Appointment Slip (PDF)
                    </button>
            </div>
            </div>
        `;
    } else {
        qrSlipBox.innerHTML = `<h4>Accept a blood request to view your Appointment QR Code and download your Appointment Slip (PDF)</h4>`;
    }
}



async function submitAcceptDonation() {
    if (!selectedRequestId) {
        if (allMatchRequest.length > 0) {
            selectedRequestId = allMatchRequest[0].id;
        } else {
            alert("Please select a matched request first.");
            return;
        }
    }

    const payload = { donation_location: selectedDonationMode };

    if (selectedDonationMode === 'home') {
        const donorPincode = document.getElementById('inlineDonorPincode')?.value.trim();
        const donorAddress = document.getElementById('inlineDonorAddress')?.value.trim();

        if (!donorPincode) {
            alert("Please enter your area pincode to check Blood Van pool (min 5 requests)");
            return;
        }
        if (!donorAddress) {
            alert("Please enter your pickup address");
            return;
        }
        payload.donor_pincode = donorPincode;
        payload.donor_home_address = donorAddress;
    }

    const btn = document.getElementById('confirmAcceptBtn');
    if (btn) {
        btn.disabled = true;
        btn.textContent = "Processing...";
    }

    try {
        const response = await authFetch('/api/blood_request/' + selectedRequestId + '/accept/', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const result = await response.json();

        if (response.ok) {
            alert(result.message || "Request accepted! Your Appointment QR & Slip are ready");
            activeAcceptedDonationId = selectedRequestId;
            selectedRequestId = null;
            loadDashboard();
        } else {
            alert(result.message || "Failed to accept request");
        }
    } catch (error) {
        console.error(error);
        alert("Server error while accepting request");
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.textContent = "Confirm & Generate Appointment QR";
        }
    }
}



function downloadDonorAppointmentPDF(donationId) {
    const donation = allDonation.find(d => String(d.id) === String(donationId));
    if (!donation) return;

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    const donorName = donorProfileData?.name || 'Donor';
    const hospitalName = donation.hospital_details?.name || 'Hospital';
    const hospitalAddress = donation.hospital_details?.address || 'N/A';
    const hospitalContact = donation.hospital_details?.contact_number || 'N/A';
    const donationMode = donation.donation_location === 'home' ? 'Home Collection (Blood Mobile Van)' : 'At Hospital';
    const appDate = donation.donor_appointment_date
        ? new Date(donation.donor_appointment_date).toLocaleString('en-IN')
        : 'Pending Hospital / Van Schedule';

    // Header Banner (BloodNation)
    doc.setFillColor(69, 69, 229);
    doc.rect(0, 0, 210, 38, 'F');
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);

    const bloodText = "Blood";
    const nationText = "Nation";
    const bloodWidth = doc.getTextWidth(bloodText);
    const nationWidth = doc.getTextWidth(nationText);
    const totalLogoWidth = bloodWidth + nationWidth + 8;
    const startX = (210 - totalLogoWidth) / 2;

    doc.setTextColor(255, 255, 255);
    doc.text(bloodText, startX, 18);
    doc.setTextColor(255, 220, 100);
    doc.text(nationText, startX + bloodWidth, 18);

    const hx = startX + bloodWidth + nationWidth + 4.5;
    const hy = 14.5;
    doc.setFillColor(235, 45, 75);
    doc.circle(hx - 1.3, hy, 1.4, 'F');
    doc.circle(hx + 1.3, hy, 1.4, 'F');
    doc.triangle(hx - 2.6, hy + 0.5, hx + 2.6, hy + 0.5, hx, hy + 3.8, 'F');

    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor(230, 235, 255);
    doc.text("BloodNation - Official Donor Appointment Slip", 105, 28, { align: "center" });

    // Sub-header & Date
    doc.setTextColor(60, 60, 60);
    doc.setFontSize(11);
    doc.text("Generated Date: " + new Date().toLocaleString('en-IN'), 15, 46);
    doc.text("Appointment ID: #" + donation.id, 148, 46);
    doc.setDrawColor(200, 200, 200);
    doc.line(15, 52, 195, 52);

    // Details Section
    doc.setFontSize(11.5);
    doc.setTextColor(0, 0, 0);
    let y = 62;

    const details = [
        ["Donor Name:", donorName],
        ["Blood Group:", donation.blood_group_required || donorProfileData?.blood_group || 'N/A'],
        ["Units Committed:", (donation.units_required || 1) + " Unit(s)"],
        ["Donation Mode:", donationMode],
        ["Appointment Date:", appDate],
        ["Hospital Name:", hospitalName],
        ["Hospital Contact:", hospitalContact],
        ["Hospital Address:", hospitalAddress]
    ];

    if (donation.donation_location === 'home') {
        details.push(["Area Pincode:", donation.donor_pincode || 'N/A']);
        details.push(["Pickup Address:", donation.donor_home_address || 'N/A']);

        if (donation.assigned_van_details) {
            const van = donation.assigned_van_details;
            details.push(["Assigned Van No.:", van.van_number]);
            const staffList = (van.staff_details || []).map(s => s.name + " (" + s.post + ")").join(', ');
            details.push(["Van Medical Staff:", staffList || 'Assigned Medical Team']);
        } else if (donation.area_pool_status) {
            details.push(["Van Pool Status:", donation.area_pool_status.current_count + "/5 Requests in Area (Van dispatched at 5+)"]);
        }
    }

    details.forEach(([label, value]) => {
        doc.setFont("helvetica", "bold");
        doc.text(label, 15, y);
        doc.setFont("helvetica", "normal");
        const wrapped = doc.splitTextToSize(String(value), 120);
        doc.text(wrapped, 68, y);
        y += (wrapped.length * 6.5) + 2;
    });

    if (donation.donation_location === 'home') {
        doc.setFont("helvetica", "italic");
        doc.setFontSize(9);
        doc.setTextColor(160, 30, 30);
        doc.text("Note: Blood collection takes place inside the sterile Blood Mobile Van parked outside your house.", 15, y + 2);
        y += 8;
    }

    doc.line(15, y + 2, 195, y + 2);
    y += 10;

    const qrImgElement = document.getElementById('donorQrImg_' + donation.id);
    if (qrImgElement && qrImgElement.complete && qrImgElement.naturalWidth > 0) {
        try {
            const canvas = document.createElement('canvas');
            canvas.width = qrImgElement.naturalWidth;
            canvas.height = qrImgElement.naturalHeight;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(qrImgElement, 0, 0);
            const qrBase64Data = canvas.toDataURL('image/png');
            doc.addImage(qrBase64Data, 'PNG', 15, y, 45, 45);
        } catch (err) {
            console.warn("Could not embed QR image into PDF:", err);
        }
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(69, 69, 229);
    doc.text("Donor Appointment Verification Token:", 68, y + 10);

    doc.setFont("courier", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(0, 0, 0);
    doc.text(String(donation.donor_qr_token), 68, y + 20);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text("Present this QR code at the Hospital Counter or to the", 68, y + 29);
    doc.text("Blood Mobile Van Medical Officer before blood collection.", 68, y + 36);

    doc.save("BloodNation_Donor_Appointment_" + donation.id + ".pdf");
}

async function loadDashboard() {
    try {
        const response = await authFetch('/api/donor/dashboard/', {
            method: "GET"
        });
        const result = await response.json();

        if (response.status === 200) {
            donorProfileData = Array.isArray(result.profile) ? result.profile[0] : result.profile;
            heading.textContent = `${donorProfileData.name} Dashboard`;

            if (donorProfileData) {
                profile.innerHTML = `
                    <h4>${donorProfileData.name}</h4>
                    <div class="proDivOne">
                        <div class="proDivTwo"><h5>Email</h5>${donorProfileData.email || 'N/A'}</div>
                        <div class="proDivTwo"><h5>Address</h5>${donorProfileData.address || 'Not Provided'}</div>
                        <div class="proDivTwo"><h5>Blood Group</h5>${donorProfileData.blood_group}</div>
                        <div class="proDivTwo"><h5>Admit Hospital</h5>${donorProfileData.hospital_details?.name || 'None'}</div>
                        <div class="proDivTwo"><h5>Disease History</h5>${donorProfileData.disease_history || 'None'}</div>
                        <div class="proDivTwo"><h5>Is Eligible</h5>${donorProfileData.is_eligible ? 'Yes' : 'No'}</div>
                        <div class="proDivTwo"><h5>Last Donation</h5>${donorProfileData.last_donation_date || 'Never'}</div>
                    </div>
                `;
            }

            allMatchRequest = result.matching_requests || [];
            allDonation = result.my_accepted_donations || [];
            allWellnessSummaries = result.wellness_summaries || [];

            if (!selectedRequestId && allMatchRequest.length > 0) {
                selectedRequestId = allMatchRequest[0].id;
            }
            if (!activeAcceptedDonationId && allDonation.length > 0) {
                activeAcceptedDonationId = allDonation[0].id;
            }


            renderWellnessSummaries(allWellnessSummaries);
            renderMatchRequest(allMatchRequest);
            renderMyDonation(allDonation);
            renderDonationMode();
            renderHomeVanSection();
            renderQrAndSlipSection();

        } else if (response.status === 401 || response.status === 403) {
            alert(result.message || "Unauthorized");
        }
    } catch (error) {
        console.error(error);
        alert("Connection lost with server");
    }
}

loadDashboard();
