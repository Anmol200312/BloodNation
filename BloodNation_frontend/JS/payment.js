const details = document.getElementById('detailsPay');
const mode = document.getElementById('modePay');
const appointment = document.getElementById('appointmentPay');
const heading = document.querySelector('h2');
const urlParams = new URLSearchParams(window.location.search);
const requestId = urlParams.get('request_id');

let currentRequest = null;
const price_per_unit = 1000;

async function loadDashboard() {
    try {
        const response = await authFetch('/api/patient/dashboard/', {
            method: "GET"
        });

        const result = await response.json();

        if (response.status === 200) {
            heading.textContent = `${result.profile?.name || 'Patient'} Payment Dashboard`;
            currentRequest = result.my_requests.find(req => String(req.id) === String(requestId));
            if (!currentRequest) {
                details.innerHTML = `<div class="reqDivOne">
            <h3>Request Not Fount</h3>
            <div>`;
            }
            const totalAmount = currentRequest.units_required * price_per_unit;
            const deliveryDate = currentRequest.patient_delivery_date
                ? new Date(currentRequest.patient_delivery_date).toLocaleString('en-IN')
                : 'Not Set';
            details.innerHTML = `
            <h4>${currentRequest?.hospital_details?.name || 'N/A'}</h4>
            <div class="reqDivOne">
            <div class="reqDivTwo"><h5>Request ID</h5>#${currentRequest.id}</div>
            <div class="reqDivTwo"><h5>Blood Group</h5>${currentRequest?.blood_group_required}</div>
            <div class="reqDivTwo"><h5>Units</h5>${currentRequest?.units_required}</div>
            <div class="reqDivTwo"><h5>Delivery Date</h5>${deliveryDate}</div>
            <div class="reqDivTwo"><h5>Payment</h5>${currentRequest.payment_status ? currentRequest.payment_status.toUpperCase() : 'UNPAID'}</div>
            <div class="reqDivTwo"><h5>Donor Name</h5>${currentRequest.donor_details?.name || currentRequest.accepted_by_donor?.name || 'None'}</div>
            <div class="reqDivTwo"><h5>Collection Type</h5>${currentRequest.donation_location === 'home' ? 'Home Collection' : 'At Hospital'}</div>
            <div class="reqDivTwo"><h5>Assigned Doctor</h5>${currentRequest.doctor_details?.name || 'Not Assigned'}</div>
            <div class="reqDivTwo"><h5>Per Unit Amount</h5>${price_per_unit}</div>
            <div class="reqDivTwo"><h5>Total Amount</h5>${totalAmount}</div>      
            </div>`

            mode.innerHTML = `
                <div class="modeDivOne">
                <div class="modeDivTwo"><button type="button" id="modeOnlineBtn" onclick="selectMode('online')">Online Payment (UPI / Card)</button></div>
                <div class="modeDivTwo"><button type="button" id="modeCashBtn" onclick="selectMode('cash')">Cash at Hospital</button></div>
                </div>`
        }

        appointment.innerHTML = `
            <div class="appointmentDivOne">
                <div id="paymentLeft" class="appointmentDivTwo"></div>
                <div id="qrRight" class="appointmentDivTwo"></div>
            `;
        if (currentRequest.payment_status === 'paid' || currentRequest.payment_method) {
            selectMode(currentRequest.payment_method || 'cash', true);
        }
    }
    catch (error) {
        console.log(error);
        alert("Failed to load request details");
    }
}

let qrRefreshTimer = null;


function selectMode(mode, isAlreadyConfirmed = false) {

    if (qrRefreshTimer) clearInterval(qrRefreshTimer);

    document.getElementById('modeOnlineBtn')?.classList.toggle('active', mode === 'online');
    document.getElementById('modeCashBtn')?.classList.toggle('active', mode === 'cash');

    const isFullyPaidOnline = currentRequest?.payment_status === 'paid' || (isAlreadyConfirmed && mode === 'online');

    if (isFullyPaidOnline) {
        if (modeCashBtn) modeCashBtn.style.display = 'none';
        if (modeOnlineBtn) modeOnlineBtn.disabled = 'none';
    }

    const totalAmount = (currentRequest?.units_required || 1) * price_per_unit;
    const leftBox = document.getElementById('paymentLeft');

    if (mode === 'online') {
        leftBox.innerHTML = `
            <h4 id="paymentHeading">Online Payment Of ₹${totalAmount}</h4>
                        ${isFullyPaidOnline
                ? `<p style="color: green; font-weight: bold; font-size: large;">Online Payment Completed</p>`
                : `
            <div class="paymentsDiv">
            <h4 id="payment">Payment Type</h4>
            <select id="onlineSubMethod" onchange="toggleOnlineInputs()">
                <option value="upi_qr">Scan UPI QR (Auto-refreshes in 5 min)</option>
                <option value="upi_id">Enter UPI ID</option>
                <option value="card">Debit / Credit Card</option>
            </select>
            </div>
            <div id="onlineSubInputs" style="margin-top: 10px;"></div>
            <button type="button" class="paySubmitBtn" onclick="confirmPayment('online')">Confirm Payment (₹${totalAmount})</button>`}`;

        if (!isFullyPaidOnline) {
            toggleOnlineInputs();
        }
    } else if (mode === 'cash') {
        const isCashConfirmed = isAlreadyConfirmed || currentRequest?.payment_method === 'cash';
        leftBox.innerHTML = `
            <h4>Cash Payment</h4>
            <div id="cashDiv">
            <p><strong>Mode </strong> Cash</p>
            <p><strong>Price </strong><span>₹${totalAmount}</span></p>
            <p style="color:blue;">Pay ₹${totalAmount} in cash at hospital counter</p>
            </div>
            ${isAlreadyConfirmed
                ? `<p style="color: rgb(121, 21, 21); font-weight: bolder;font-size:xx-large;">Cash Mode Confirmed</p>`
                : `<button type="button" class="paySubmitBtn" onclick="confirmPayment('cash')">Confirm Cash & Generate QR</button>`
            }
        `;
    }

    if ((isAlreadyConfirmed && currentRequest?.payment_method || isFullyPaidOnline) && currentRequest?.qr_token) {
        renderQRCode(currentRequest.qr_token);
    }
}

function toggleOnlineInputs() {
    if (qrRefreshTimer) clearInterval(qrRefreshTimer);

    const type = document.getElementById('onlineSubMethod')?.value;
    const subBox = document.getElementById('onlineSubInputs');
    const totalAmount = (currentRequest?.units_required || 1) * price_per_unit;

    if (type === 'upi_qr') {
        subBox.innerHTML = `
            <div class="dynamic-pay-qr">
                <img id="livePaymentQrImg" src="" alt="UPI Payment QR" style="width:150px; height:150px;">
                <p id="qrTimerText" style="color: rgb(121, 21, 21); font-weight: bold; margin: 6px 0 0 0;">
                    QR refreshes in: 05:00
                </p>
                <small style="color:white;margin-top:5px;font-size:medium">Scan with any UPI App (GPay / PhonePe / Paytm)</small>
            </div>
        `;
        startFiveMinutePaymentQR(totalAmount);
    } else if (type === 'upi_id') {
        subBox.innerHTML = `<div id="upiIdDiv"><input type="text" id="upiId" placeholder="Enter UPI ID (e.g. name@okicici)"></div>`;
    } else {
        subBox.innerHTML = `
            <div class="cardDiv">
            <input type="text" class="cardTwo" placeholder="Card Number (16 Digits)">
            <input type="text" class="cardTwo" placeholder="MM/YY">
            <input type="password" class="cardTwo" placeholder="CVV">
            </cardDiv>
        `;
    }
}

function startFiveMinutePaymentQR(amount) {
    let timeLeft = 300;
    const MY_UPI_ID = "aapki_upi_id@okaxis";

    function generateNewQR() {
        const uniqueSession = `REQ${requestId}_${Date.now()}`;
        const hospitalName = encodeURIComponent(currentRequest?.hospital_details?.name || 'BloodNation');

        const upiPayload = encodeURIComponent(`upi://pay?pa=${MY_UPI_ID}&pn=${hospitalName}&am=${amount}&cu=INR&tr=${uniqueSession}`);
        const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${upiPayload}`;

        const imgEl = document.getElementById('livePaymentQrImg');
        if (imgEl) imgEl.src = qrUrl;
    }

    generateNewQR();

    qrRefreshTimer = setInterval(() => {
        timeLeft--;

        if (timeLeft <= 0) {
            timeLeft = 300;
            generateNewQR();
        }

        const minutes = String(Math.floor(timeLeft / 60)).padStart(2, '0');
        const seconds = String(timeLeft % 60).padStart(2, '0');
        const timerEl = document.getElementById('qrTimerText');
        if (timerEl) {
            timerEl.textContent = `QR refreshes in: ${minutes}:${seconds}`;
        }
    }, 1000);
}


async function confirmPayment(method) {

    const submitBtn = document.querySelector('.paySubmitBtn');
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Processing...";
        submitBtn.style.opacity = "0.6";
        submitBtn.style.cursor = "not-allowed";
    }
    try {
        const response = await authFetch(`/api/blood_request/${requestId}/confirm_payment/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ payment_method: method })
        });

        const result = await response.json();

        if (response.ok) {
            alert("Payment confirmed! Your QR code is ready");
            currentRequest.payment_method = method;
            if (method === 'online') {
                currentRequest.payment_status = 'paid';
            }
            const token = result.data?.qr_token || currentRequest.qr_token;
            selectMode(method, true);
            renderQRCode(token);
        } else {
            alert(result.message || result.detail || "Failed to confirm payment");
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.textContent = method === 'cash' ? "Confirm Cash & Generate QR" : "Confirm Payment";
                submitBtn.style.opacity = "1";
                submitBtn.style.cursor = "pointer";
            }
        }
    } catch (error) {
        console.error(error);
        alert("Server error while confirming payment");
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.style.opacity = "1";
            submitBtn.style.cursor = "pointer";
        }
    }
}


function renderQRCode(qrToken) {
    const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${qrToken}`;
    document.getElementById('qrRight').innerHTML = `
        <div class="qrCard">
        <div id="cashQR">
            <img src="${qrApiUrl}" id="finalAppointmentQrImg" crossorigin="anonymous" alt="Appointment QR Code">
            <p style="font-weight:bold;font-size:larger;color:rgb(121, 21, 21);">Scan at Hospital Counter</p>
            <small style="color:white;font-weight:bold;font-size:large">Token: ${qrToken}</small>
            </div>
            <button type="button" class="downloadSlipBtn" onclick="downloadPaymentSlipPDF('${qrToken}')">
                Download Payment Slip (PDF)
            </button>
        </div>
    `;
}

function downloadPaymentSlipPDF(qrToken) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    const totalAmount = (currentRequest?.units_required || 1) * price_per_unit;
    const patientName = currentRequest?.patient_details?.name || 'Patient';
    const hospitalName = currentRequest?.hospital_details?.name || 'Hospital';
    const hospitalAddress = currentRequest?.hospital_details?.address || 'N/A';
    const hospitalContact = currentRequest?.hospital_details?.contact_number || 'N/A';
    const paymentMethod = (currentRequest?.payment_method || 'Online / Cash').toUpperCase();
    const deliveryDate = currentRequest?.patient_delivery_date
        ? new Date(currentRequest.patient_delivery_date).toLocaleString('en-IN')
        : 'Not Set';

    // Header Banner (Blood Nation)
    doc.setFillColor(69, 69, 229);
    doc.rect(0, 0, 210, 38, 'F');
    // Centered Logo: "Blood" (White) + "Nation" (Light Yellow/Gold) + Red Heart Shape
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    const bloodText = "Blood";
    const nationText = "Nation";
    const bloodWidth = doc.getTextWidth(bloodText);
    const nationWidth = doc.getTextWidth(nationText);
    const heartSpace = 8;
    const totalLogoWidth = bloodWidth + nationWidth + heartSpace;
    const startX = (210 - totalLogoWidth) / 2;
    // "Blood" in White
    doc.setTextColor(255, 255, 255);
    doc.text(bloodText, startX, 18);
    // "Nation" in Gold/Light Accent
    doc.setTextColor(255, 220, 100);
    doc.text(nationText, startX + bloodWidth, 18);
    // Red Vector Heart Icon right after "Nation"
    const hx = startX + bloodWidth + nationWidth + 4.5;
    const hy = 14.5;
    doc.setFillColor(235, 45, 75);
    doc.circle(hx - 1.3, hy, 1.4, 'F');
    doc.circle(hx + 1.3, hy, 1.4, 'F');
    doc.triangle(hx - 2.6, hy + 0.5, hx + 2.6, hy + 0.5, hx, hy + 3.8, 'F');
    // Subtitle centered below logo
    doc.setFont("helvetica", "normal");

    doc.setFontSize(11);
    doc.setTextColor(230, 235, 255);
    doc.text("BloodNation - Official Payment Slip", 105, 28, { align: "center" });

    // Sub-header & Date
    doc.setTextColor(60, 60, 60);
    doc.setFontSize(11);
    doc.text(`Receipt Date: ${new Date().toLocaleString('en-IN')}`, 15, 42);
    doc.text(`Request ID: #${currentRequest?.id || requestId}`, 150, 42);

    doc.setDrawColor(200, 200, 200);
    doc.line(15, 53, 195, 53);

    // Details Section
    doc.setFontSize(12);
    doc.setTextColor(0, 0, 0);
    let y = 64;

    const details = [
        ["Patient Name:", patientName],
        ["Hospital Name:", hospitalName],
        ["Hospital Contact:", hospitalContact],
        ["Hospital Address:", hospitalAddress],
        ["Blood Group Required:", currentRequest?.blood_group_required || 'N/A'],
        ["Units Required:", `${currentRequest?.units_required || 1} Unit(s)`],
        ["Delivery Date:", deliveryDate],
        ["Payment Mode:", paymentMethod],
        ["Payment Status:", "CONFIRMED"],
        ["Total Amount Paid:", `Rs. ${totalAmount}/-`]
    ];

    details.forEach(([label, value]) => {
        doc.setFont("helvetica", "bold");
        doc.text(label, 15, y);
        doc.setFont("helvetica", "normal");
        doc.text(String(value), 75, y);
        y += 9;
    });

    doc.line(15, y + 2, 195, y + 2);
    y += 12;

    const qrImgElement = document.getElementById('finalAppointmentQrImg');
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
    doc.text("Hospital Verification Token:", 68, y + 10);
    doc.setFont("courier", "bold");
    doc.setFontSize(10);
    doc.setTextColor(0, 0, 0);
    doc.text(String(qrToken), 68, y + 20);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text("Scan this QR code at the hospital counter", 68, y + 28);
    doc.text("to verify and collect your blood units", 68, y + 38);

    doc.save(`BloodNation_Receipt_Req_${currentRequest?.id || requestId}.pdf`);
}

loadDashboard();