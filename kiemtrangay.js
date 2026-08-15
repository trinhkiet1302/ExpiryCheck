let html5QrcodeScanner = null;
let isProcessingScan = false;
let lastScannedBarcode = null;

function switchTab(type) {
  const btnScan = document.getElementById("btn-tab-scan");
  const btnManual = document.getElementById("btn-tab-manual");
  const scannerContainer = document.getElementById("scanner-container");
  if (type === "scan") {
    btnScan.classList.add("active");
    btnManual.classList.remove("active");
    scannerContainer.style.display = "block";
    const infoBox = document.getElementById("scanResultInfo");
    if (infoBox) {
      infoBox.className = "scan-result-info";
      infoBox.innerHTML = "";
    }
    startCameraScanner();
  } else {
    btnManual.classList.add("active");
    btnScan.classList.remove("active");
    scannerContainer.style.display = "none";
    stopCameraScanner();
  }
}

async function startCameraScanner() {
  if (!html5QrcodeScanner) {
    html5QrcodeScanner = new Html5Qrcode("reader", {
      formatsToSupport: [
        Html5QrcodeSupportedFormats.EAN_13,
        Html5QrcodeSupportedFormats.EAN_8,
        Html5QrcodeSupportedFormats.UPC_A,
        Html5QrcodeSupportedFormats.UPC_E,
        Html5QrcodeSupportedFormats.CODE_128,
        Html5QrcodeSupportedFormats.CODE_39,
        Html5QrcodeSupportedFormats.ITF,
      ],
    });
  }

  isProcessingScan = false;

  try {
    await html5QrcodeScanner.start(
      { facingMode: "environment" },
      {
        fps: 15,
        qrbox: { width: 300, height: 120 },
      },
      onScanSuccess,
      onScanFailure,
    );
  } catch (err) {
    console.log(err);
    alert(t("check_alert_camera_error"));
  }
}

async function stopCameraScanner() {
  if (!html5QrcodeScanner) {
    return;
  }

  try {
    if (html5QrcodeScanner.isScanning) {
      await html5QrcodeScanner.stop();

      console.log("Đã dừng camera");
    }
  } catch (err) {
    console.log("Lỗi dừng scanner:", err);
  }
}

function onScanFailure(error) {}

async function onScanSuccess(decodedText, decodedResult) {
  if (isProcessingScan) return;

  isProcessingScan = true;
  lastScannedBarcode = decodedText;

  const infoBox = document.getElementById("scanResultInfo");

  if (infoBox) {
    infoBox.className = "scan-result-info show";
    infoBox.innerHTML = `
            <div class="srow">
                <i class="fa-solid fa-spinner fa-spin"></i>
                ${t("check_scan_searching")}
            </div>
        `;
  }

  try {
    await stopCameraScanner();
  } catch (err) {
    console.log("Lỗi dừng camera:", err);
  }

  // Tìm sản phẩm theo mã vạch
  const product = await lookupProductByBarcode(decodedText);

  if (product) {
    const prodName = document.getElementById("prodName");

    if (prodName) {
      prodName.value = product.name;
    }

    infoBox.innerHTML = `
            <div class="srow">
                <i class="fa-solid fa-circle-check"></i>
                ${t("check_scan_found")}
            </div>

            <div class="srow">
                <strong>${product.name}</strong>
            </div>

            <div class="srow">
                ${t("check_scan_barcode_label")} <b>${decodedText}</b>
            </div>

            <div class="srow" style="font-size:13px;color:#666;">
                ${t("check_scan_source_label")} ${product.source}
            </div>

            <div class="scan-result-actions">

                <button
                    class="btn-continue"
                    onclick="switchTab('manual')">
                    <i class="fa-solid fa-arrow-right"></i>
                    ${t("check_scan_btn_continue_hsd")}
                </button>

                <button
                    class="btn-rescan"
                    onclick="rescanBarcode()">
                    <i class="fa-solid fa-rotate"></i>
                    ${t("check_scan_btn_rescan")}
                </button>

            </div>
        `;
  } else {
    infoBox.innerHTML = `
            <div class="srow not-found">
                <i class="fa-solid fa-triangle-exclamation"></i>
                ${t("check_scan_not_found")}
            </div>

            <div class="srow">
                ${t("check_scan_barcode_label")}
                <b>${decodedText}</b>
            </div>

            <div class="srow" style="font-size:13px;color:#666;">
                ${t("check_scan_manual_hint")}
            </div>

            <div class="scan-result-actions">

                <button
                    class="btn-continue"
                    onclick="switchTab('manual')">
                    <i class="fa-solid fa-pen-to-square"></i>
                    ${t("check_scan_btn_manual")}
                </button>

                <button
                    class="btn-rescan"
                    onclick="rescanBarcode()">
                    <i class="fa-solid fa-rotate"></i>
                    ${t("check_scan_btn_rescan2")}
                </button>

            </div>
        `;
  }

  isProcessingScan = false;
}

function rescanBarcode() {
  const infoBox = document.getElementById("scanResultInfo");
  infoBox.className = "scan-result-info";
  infoBox.innerHTML = "";
  startCameraScanner();
}

const BARCODE_DB_KEY = "expirycheck_barcode_db";

function getBarcodeDB() {
  return JSON.parse(localStorage.getItem(BARCODE_DB_KEY)) || {};
}

function getLocalBarcodeName(barcode) {
  const db = getBarcodeDB();
  return db[barcode] || null;
}

function saveLocalBarcodeName(barcode, name) {
  if (!barcode || !name) return;

  const db = getBarcodeDB();

  db[barcode] = name;

  localStorage.setItem(BARCODE_DB_KEY, JSON.stringify(db));
}

async function lookupProductByBarcode(barcode) {
  console.log("================================");
  console.log("ĐANG TÌM MÃ:", barcode);
  console.log("================================");
  const localName = getLocalBarcodeName(barcode);

  if (localName) {
    console.log("Tìm thấy trong dữ liệu local:", localName);

    return {
      name: localName,
      source: t("check_scan_source_local"),
    };
  }

  try {
    const url = `https://world.openfoodfacts.org/api/v3/product/${encodeURIComponent(barcode)}?product_type=all&lc=vi&cc=vn`;

    console.log("Gọi Open Food Facts:");
    console.log(url);

    const response = await fetch(url);

    console.log("HTTP:", response.status);

    if (response.ok) {
      const data = await response.json();

      console.log("Open Food Facts:", data);

      if (data.product) {
        const product = data.product;

        const name =
          product.product_name_vi ||
          product.product_name_en ||
          product.product_name ||
          product.generic_name_vi ||
          product.generic_name ||
          product.abbreviated_product_name ||
          product.brands;

        if (name) {
          saveLocalBarcodeName(barcode, name);

          return {
            name: name,
            source: "Open Food Facts",
          };
        }
      }
    }
  } catch (error) {
    console.error("Lỗi Open Food Facts:", error);
  }

  // Không tìm thấy sản phẩm
  console.log("Không tìm thấy sản phẩm với mã:", barcode);

  return null;
}

function showToast(message, duration = 3000) {
  const toast = document.getElementById("toast");
  if (!toast) {
    alert(message);
    return;
  }
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    toast.classList.remove("show");
  }, duration);
}

function checkExpiryDate() {
  const name =
    document.getElementById("prodName").value.trim() ||
    t("check_default_product_name");
  const nsx = document.getElementById("prodNSX").value;
  const hsd = document.getElementById("prodHSD").value;
  const resultBox = document.getElementById("resultBox");
  if (!hsd) {
    alert(t("check_alert_need_hsd"));
    return;
  }
  const today = new Date();
  const hsdDate = new Date(hsd);
  today.setHours(0, 0, 0, 0);
  hsdDate.setHours(0, 0, 0, 0);
  if (nsx) {
    const nsxDate = new Date(nsx);
    if (nsxDate > hsdDate) {
      alert(t("check_alert_nsx_after_hsd"));
      return;
    }
  }
  const diffTime = hsdDate - today;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  if (diffDays < 0) {
    resultBox.className = "result-alert show expired";
    resultBox.innerHTML = `
            <i class="fa-solid fa-triangle-exclamation"></i>
            ${t("check_result_expired_html", { name: name, days: Math.abs(diffDays) })}
            `;
  } else if (diffDays <= 30) {
    resultBox.className = "result-alert show warning";
    resultBox.innerHTML = `
            <i class="fa-solid fa-triangle-exclamation"></i>
            ${t("check_result_warning_html", { name: name, days: diffDays })}
            `;
  } else {
    resultBox.className = "result-alert show safe";
    resultBox.innerHTML = `
            <i class="fa-solid fa-triangle-exclamation"></i>
            ${t("check_result_safe_html", { name: name, days: diffDays })}
            `;
  }
}
function getProductKey() {
  const user = getCurrentUser();

  if (!user) {
    return "expirycheck_products_guest";
  }

  return "expirycheck_products_" + user.username;
}

function getSavedProducts() {
  const PRODUCT_KEY = getProductKey();

  return JSON.parse(localStorage.getItem(PRODUCT_KEY)) || [];
}

function saveProducts(products) {
  const PRODUCT_KEY = getProductKey();

  localStorage.setItem(PRODUCT_KEY, JSON.stringify(products));
}

function prepareProductToSave() {
  const name = document.getElementById("prodName").value.trim();
  const nsx = document.getElementById("prodNSX").value;
  const hsd = document.getElementById("prodHSD").value;

  if (!name || !hsd) {
    alert(t("check_alert_need_name_hsd"));
    return;
  }

  const productToSave = {
    id: Date.now(),
    name: name,
    category: "Sản phẩm",
    qty: 1,
    nsx: nsx,
    date: hsd,
    barcode: lastScannedBarcode || "",
  };

  const products = getSavedProducts();

  products.push(productToSave);

  saveProducts(products);

  alert(t("check_alert_saved"));

  const saveBtn = document.getElementById("saveProductBtn");
  if (saveBtn) saveBtn.style.display = "none";
}

window.saveCheckedProduct = prepareProductToSave;

document.addEventListener("DOMContentLoaded", function () {
  const saveBtn = document.getElementById("saveProductBtn");

  if (saveBtn) {
    saveBtn.addEventListener("click", prepareProductToSave);
  }
});
