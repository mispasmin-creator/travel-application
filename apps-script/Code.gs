/**
 * ==============================================================================
 * FMS - Flight/Travel Booking Management System
 * Google Apps Script Web App Backend (Code.gs)
 * ==============================================================================
 * 
 * Instructions:
 * 1. Open your Google Sheet.
 * 2. Click Extensions > Apps Script.
 * 3. Replace all code in Code.gs with this file.
 * 4. Run `setupSheet()` once from the toolbar to automatically create the 
 *    "FMS" (54 columns) and "Users" sheets with proper headers and sample users.
 * 5. Click "Deploy" > "New deployment"
 * 6. Select type: "Web app"
 * 7. Execute as: "Me"
 * 8. Who has access: "Anyone" (Required for web app communication)
 * 9. Copy the Web App URL and paste it into your React Web App!
 * ==============================================================================
 */

var SHEET_FMS = "FMS";
var SHEET_USERS = "Users";
var SHEET_MASTER = "Master";
var UPLOADS_FOLDER_NAME = "Travel FMS Uploads";

// 54-Column Schema Header Definitions (0-indexed)
var COLUMN_HEADERS = [
  /* 0  */ "Timestamp",
  /* 1  */ "Booking No",
  /* 2  */ "Firm Name",
  /* 3  */ "Head Traveler",
  /* 4  */ "Other Travelers",
  /* 5  */ "Flight Date",
  /* 6  */ "Flight Time",
  /* 7  */ "No of Tickets",
  /* 8  */ "Type of Booking",
  /* 9  */ "Booked By",
  /* 10 */ "Agent Name",
  /* 11 */ "Agent Rate",
  /* 12 */ "Self Name",
  /* 13 */ "Self Rate",
  /* 14 */ "Col 14 (Reserved)",
  /* 15 */ "Indent Timestamp",
  /* 16 */ "Col 16 (Reserved)",
  /* 17 */ "TRP No",
  /* 18 */ "Person Name",
  /* 19 */ "No of Persons",
  /* 20 */ "From",
  /* 21 */ "To",
  /* 22 */ "Type of Travel",
  /* 23 */ "Departure Date",
  /* 24 */ "Reason",
  /* 25 */ "Uploaded File URL",
  /* 26 */ "Col 26 (Reserved)",
  /* 27 */ "Booking Timestamp",
  /* 28 */ "Col 28 (Reserved)",
  /* 29 */ "Travels Name",
  /* 30 */ "Per Ticket Amount",
  /* 31 */ "Total Amount",
  /* 32 */ "Status",
  /* 33 */ "Col 33 (Reserved)",
  /* 34 */ "Travel Timestamp",
  /* 35 */ "Col 35 (Reserved)",
  /* 36 */ "Status of Travel",
  /* 37 */ "Travels Name (S3)",
  /* 38 */ "Per Ticket Amount (S3)",
  /* 39 */ "Total Amount (S3)",
  /* 40 */ "Bill Number",
  /* 41 */ "Type of Bill",
  /* 42 */ "Copy of Bill URL",
  /* 43 */ "Charges",
  /* 44 */ "Col 44 (Reserved)",
  /* 45 */ "Payment Timestamp",
  /* 46 */ "Col 46 (Reserved)",
  /* 47 */ "Status2",
  /* 48 */ "Amount Paid",
  /* 49 */ "Col 49 (Reserved)",
  /* 50 */ "Tally Timestamp",
  /* 51 */ "Col 51 (Reserved)",
  /* 52 */ "Status3",
  /* 53 */ "Remark"
];

/**
 * One-Click Setup function: Creates sheets and sample data if not present.
 * Run this function once from the Apps Script editor menu!
 */
function setupSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  // 1. Setup FMS Sheet
  var fmsSheet = ss.getSheetByName(SHEET_FMS);
  if (!fmsSheet) {
    fmsSheet = ss.insertSheet(SHEET_FMS);
  }
  
  if (fmsSheet.getLastRow() === 0) {
    fmsSheet.getRange(1, 1, 1, COLUMN_HEADERS.length).setValues([COLUMN_HEADERS]);
    fmsSheet.getRange(1, 1, 1, COLUMN_HEADERS.length).setBackground("#0f172a").setFontColor("#ffffff").setFontWeight("bold");
    fmsSheet.setFrozenRows(1);
  }

  // 2. Setup Users Sheet
  var usersSheet = ss.getSheetByName(SHEET_USERS);
  if (!usersSheet) {
    usersSheet = ss.insertSheet(SHEET_USERS);
  }

  if (usersSheet.getLastRow() === 0) {
    var userHeaders = ["Username", "Password", "Role", "Firm Name", "Permissions JSON"];
    usersSheet.getRange(1, 1, 1, userHeaders.length).setValues([userHeaders]);
    usersSheet.getRange(1, 1, 1, userHeaders.length).setBackground("#0284c7").setFontColor("#ffffff").setFontWeight("bold");
    usersSheet.setFrozenRows(1);

    var sampleUsers = [
      [
        "admin",
        "password123",
        "Super Administrator",
        "Global Enterprises Ltd",
        JSON.stringify({ bookingDetails: true, indentForm: true, bookingOfTicket: true, travelCancelled: true, getPayment: true, tallyEntry: true })
      ],
      [
        "indent_officer",
        "password123",
        "Indent & Logistics Officer",
        "Global Enterprises Ltd",
        JSON.stringify({ bookingDetails: true, indentForm: true, bookingOfTicket: false, travelCancelled: false, getPayment: false, tallyEntry: false })
      ],
      [
        "ticket_agent",
        "password123",
        "Ticketing Executive",
        "Skylink Travel Solutions",
        JSON.stringify({ bookingDetails: false, indentForm: false, bookingOfTicket: true, travelCancelled: true, getPayment: false, tallyEntry: false })
      ],
      [
        "accounts",
        "password123",
        "Accounts & Finance Head",
        "Global Enterprises Ltd",
        JSON.stringify({ bookingDetails: true, indentForm: false, bookingOfTicket: false, travelCancelled: false, getPayment: true, tallyEntry: true })
      ]
    ];
    usersSheet.getRange(2, 1, sampleUsers.length, userHeaders.length).setValues(sampleUsers);
  }

  Logger.log("Setup completed successfully! Sheets 'FMS' and 'Users' are ready.");
}

/**
 * Handle GET Requests
 * Endpoints:
 * - ?action=getUsers
 * - ?action=getData
 */
function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) ? e.parameter.action : "ping";

  try {
    if (action === "getUsers") {
      return responseJson(handleGetUsers(e.parameter.username, e.parameter.profiles === "1"));
    } else if (action === "getData") {
      return responseJson(e.parameter.view ? handleGetBookingList(e.parameter.view) : handleGetData());
    } else if (action === "getBookingList") {
      return responseJson(handleGetBookingList(e.parameter.view));
    } else if (action === "getBooking") {
      return responseJson(handleGetBooking(e.parameter.bookingNo));
    } else if (action === "getMaster" || action === "getMasterData") {
      return responseJson(handleGetMaster());
    } else {
      return responseJson({
        status: "success",
        message: "Travel FMS Google Apps Script API is running!",
        timestamp: new Date().toISOString()
      });
    }
  } catch (err) {
    return responseJson({
      status: "error",
      message: err.toString()
    });
  }
}

/**
 * Handle POST Requests
 * Body: { action: "createBooking" | "updateActual" | "uploadFile", ... }
 */
function doPost(e) {
  try {
    var rawContent = (e && e.postData && e.postData.contents) ? e.postData.contents : "{}";
    var payload = JSON.parse(rawContent);
    var action = payload.action;

    if (action === "createBooking") {
      return responseJson(handleCreateBooking(payload));
    } else if (action === "updateActual") {
      return responseJson(handleUpdateActual(payload));
    } else if (action === "uploadFile") {
      return responseJson(handleUploadFile(payload));
    } else if (action === "saveUser" || action === "createUser") {
      return responseJson(handleSaveUser(payload));
    } else {
      return responseJson({
        status: "error",
        message: "Unknown action: " + action
      });
    }
  } catch (err) {
    return responseJson({
      status: "error",
      message: err.toString()
    });
  }
}

/**
 * Return JSON Response
 */
function responseJson(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Format Date as YYYY-MM-DD HH:mm
 */
function formatCurrentDateTime() {
  var now = new Date();
  return Utilities.formatDate(now, Session.getScriptTimeZone() || "Asia/Kolkata", "yyyy-MM-dd HH:mm");
}

/**
 * Action: getMaster / getMasterData
 * Reads dropdown values from the 'Master' tab
 */
function getSheetCaseInsensitive(ss, targetName) {
  var sheets = ss.getSheets();
  var cleanTarget = String(targetName).toLowerCase().trim();
  for (var i = 0; i < sheets.length; i++) {
    if (sheets[i].getName().toLowerCase().trim() === cleanTarget) {
      return sheets[i];
    }
  }
  return null;
}

function handleGetMaster() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = getSheetCaseInsensitive(ss, SHEET_MASTER);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_MASTER);
    var defaultHeaders = ["Firm Name", "Type of Booking", "Booked By", "Name of Head Traveler", "Status of Travel", "Type of Bill", "Payment Status"];
    sheet.getRange(1, 1, 1, defaultHeaders.length).setValues([defaultHeaders]);
    sheet.getRange(1, 1, 1, defaultHeaders.length).setBackground("#0369a1").setFontColor("#ffffff").setFontWeight("bold");
    sheet.setFrozenRows(1);
    return {
      firmNames: [],
      typesOfBooking: [],
      bookedBy: [],
      headTravelers: [],
      statusOfTravel: [],
      typesOfBill: [],
      paymentStatuses: []
    };
  }

  var lastRow = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();
  if (lastRow <= 1 || lastCol === 0) {
    return {
      firmNames: [],
      typesOfBooking: [],
      bookedBy: [],
      headTravelers: [],
      statusOfTravel: [],
      typesOfBill: [],
      paymentStatuses: []
    };
  }

  var data = sheet.getRange(1, 1, lastRow, lastCol).getValues();

  // Detect header row: scan first 6 rows for header keywords
  var headerRowIndex = 0;
  for (var r = 0; r < Math.min(data.length, 6); r++) {
    var rowStr = data[r].map(function(c) { return String(c || "").trim().toLowerCase(); }).join(" ");
    if (rowStr.indexOf("firm") !== -1 || rowStr.indexOf("travel") !== -1 || rowStr.indexOf("status") !== -1 || rowStr.indexOf("booking") !== -1 || rowStr.indexOf("bill") !== -1 || rowStr.indexOf("payment") !== -1) {
      headerRowIndex = r;
      break;
    }
  }

  var headers = data[headerRowIndex];

  var colMap = {
    firmName: -1,
    typeOfBooking: -1,
    bookedBy: -1,
    headTraveler: -1,
    bookingStatus: -1,
    statusOfTravel: -1,
    typeOfBill: -1,
    paymentStatus: -1
  };

  var columns = {};

  for (var c = 0; c < headers.length; c++) {
    var rawHeader = String(headers[c] || "").trim();
    if (!rawHeader) continue;
    var h = rawHeader.toLowerCase().replace(/[^a-z0-9]/g, "");

    if (
      h.indexOf("typeofbill") !== -1 ||
      h.indexOf("billtype") !== -1 ||
      (h.indexOf("bill") !== -1 && h.indexOf("type") !== -1)
    ) {
      colMap.typeOfBill = c;
    } else if (
      h.indexOf("paymentstatus") !== -1 ||
      h.indexOf("payment_status") !== -1 ||
      (h.indexOf("payment") !== -1 && h.indexOf("status") !== -1)
    ) {
      colMap.paymentStatus = c;
    } else if (
      h.indexOf("statusoftravel") !== -1 ||
      h.indexOf("travelstatus") !== -1 ||
      (h.indexOf("travel") !== -1 && h.indexOf("status") !== -1) ||
      h.indexOf("traveloutcome") !== -1 ||
      (h.indexOf("outcome") !== -1 && h.indexOf("booking") === -1)
    ) {
      colMap.statusOfTravel = c;
    } else if (h.indexOf("firm") !== -1 || h.indexOf("company") !== -1) {
      colMap.firmName = c;
    } else if (h.indexOf("traveler") !== -1 || h.indexOf("traveller") !== -1 || h.indexOf("headtraveler") !== -1) {
      colMap.headTraveler = c;
    } else if (h.indexOf("bookedby") !== -1) {
      colMap.bookedBy = c;
    } else if (h.indexOf("bookingstatus") !== -1 || h.indexOf("status") !== -1) {
      colMap.bookingStatus = c;
    } else if (h.indexOf("typeofbooking") !== -1 || h.indexOf("traveltype") !== -1 || h.indexOf("bookingtype") !== -1) {
      colMap.typeOfBooking = c;
    } else if (h.indexOf("booking") !== -1) {
      if (colMap.bookingStatus === -1) colMap.bookingStatus = c;
      else if (colMap.typeOfBooking === -1) colMap.typeOfBooking = c;
    }

    // Collect all non-empty values for every column dynamically
    var colVals = [];
    for (var rowIdx = headerRowIndex + 1; rowIdx < data.length; rowIdx++) {
      var cell = String(data[rowIdx][c] === undefined || data[rowIdx][c] === null ? "" : data[rowIdx][c]).trim();
      if (cell && colVals.indexOf(cell) === -1) {
        colVals.push(cell);
      }
    }
    columns[rawHeader] = colVals;
    columns[h] = colVals;
  }

  var firmNames = [];
  var typesOfBooking = [];
  var bookedBy = [];
  var headTravelers = [];
  var bookingStatuses = [];
  var statusOfTravel = [];
  var typesOfBill = [];
  var paymentStatuses = [];

  for (var r = headerRowIndex + 1; r < data.length; r++) {
    var row = data[r];
    if (colMap.firmName !== -1 && row[colMap.firmName] !== undefined && row[colMap.firmName] !== null) {
      var val = String(row[colMap.firmName]).trim();
      if (val && firmNames.indexOf(val) === -1) firmNames.push(val);
    }
    if (colMap.typeOfBooking !== -1 && row[colMap.typeOfBooking] !== undefined && row[colMap.typeOfBooking] !== null) {
      var val = String(row[colMap.typeOfBooking]).trim();
      if (val && typesOfBooking.indexOf(val) === -1) typesOfBooking.push(val);
    }
    if (colMap.bookedBy !== -1 && row[colMap.bookedBy] !== undefined && row[colMap.bookedBy] !== null) {
      var val = String(row[colMap.bookedBy]).trim();
      if (val && bookedBy.indexOf(val) === -1) bookedBy.push(val);
    }
    if (colMap.headTraveler !== -1 && row[colMap.headTraveler] !== undefined && row[colMap.headTraveler] !== null) {
      var val = String(row[colMap.headTraveler]).trim();
      if (val && headTravelers.indexOf(val) === -1) headTravelers.push(val);
    }
    if (colMap.bookingStatus !== -1 && row[colMap.bookingStatus] !== undefined && row[colMap.bookingStatus] !== null) {
      var val = String(row[colMap.bookingStatus]).trim();
      if (val && bookingStatuses.indexOf(val) === -1) bookingStatuses.push(val);
    }
    if (colMap.statusOfTravel !== -1 && row[colMap.statusOfTravel] !== undefined && row[colMap.statusOfTravel] !== null) {
      var val = String(row[colMap.statusOfTravel]).trim();
      if (val && statusOfTravel.indexOf(val) === -1) statusOfTravel.push(val);
    }
    if (colMap.typeOfBill !== -1 && row[colMap.typeOfBill] !== undefined && row[colMap.typeOfBill] !== null) {
      var val = String(row[colMap.typeOfBill]).trim();
      if (val && typesOfBill.indexOf(val) === -1) typesOfBill.push(val);
    }
    if (colMap.paymentStatus !== -1 && row[colMap.paymentStatus] !== undefined && row[colMap.paymentStatus] !== null) {
      var val = String(row[colMap.paymentStatus]).trim();
      if (val && paymentStatuses.indexOf(val) === -1) paymentStatuses.push(val);
    }
  }

  // Fallbacks if not directly matched by colMap
  if (statusOfTravel.length === 0) {
    for (var colKey in columns) {
      var cleanK = colKey.toLowerCase().replace(/[^a-z0-9]/g, "");
      if (cleanK.indexOf("statusoftravel") !== -1 || cleanK.indexOf("travelstatus") !== -1 || cleanK.indexOf("outcome") !== -1) {
        statusOfTravel = columns[colKey];
        break;
      }
    }
  }

  if (typesOfBill.length === 0) {
    for (var colKey2 in columns) {
      var cleanK2 = colKey2.toLowerCase().replace(/[^a-z0-9]/g, "");
      if (cleanK2.indexOf("typeofbill") !== -1 || cleanK2.indexOf("billtype") !== -1 || (cleanK2.indexOf("bill") !== -1 && cleanK2.indexOf("type") !== -1)) {
        typesOfBill = columns[colKey2];
        break;
      }
    }
  }

  if (paymentStatuses.length === 0) {
    for (var colKey3 in columns) {
      var cleanK3 = colKey3.toLowerCase().replace(/[^a-z0-9]/g, "");
      if (cleanK3.indexOf("paymentstatus") !== -1 || (cleanK3.indexOf("payment") !== -1 && cleanK3.indexOf("status") !== -1)) {
        paymentStatuses = columns[colKey3];
        break;
      }
    }
  }

  return {
    firmNames: firmNames,
    typesOfBooking: typesOfBooking,
    bookedBy: bookedBy,
    headTravelers: headTravelers,
    bookingStatuses: bookingStatuses,
    statusOfTravel: statusOfTravel,
    statusOfTravelList: statusOfTravel,
    typesOfBill: typesOfBill,
    typeOfBill: typesOfBill,
    paymentStatuses: paymentStatuses,
    paymentStatus: paymentStatuses,
    columns: columns
  };
}

function getUsersSheet(ss) {
  var sheet = getSheetCaseInsensitive(ss, "Login Page");
  if (!sheet) sheet = getSheetCaseInsensitive(ss, "Users");
  if (!sheet) sheet = getSheetCaseInsensitive(ss, "Login");
  if (!sheet) {
    sheet = ss.insertSheet("Login Page");
    var userHeaders = ["Username", "Password", "Role", "Firm Name", "Page Access"];
    sheet.getRange(1, 1, 1, userHeaders.length).setValues([userHeaders]);
    sheet.getRange(1, 1, 1, userHeaders.length).setBackground("#0284c7").setFontColor("#ffffff").setFontWeight("bold");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

/**
 * Action: getUsers
 */
function handleGetUsers(filter, profilesOnly) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = getUsersSheet(ss);

  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];
  var normalizedFilter = String(filter || "").trim().toLowerCase();
  var data;
  if (normalizedFilter) {
    var matches = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    var match = matches.findIndex(function(row) { return String(row[0]).trim().toLowerCase() === normalizedFilter; });
    if (match < 0) return [];
    data = sheet.getRange(match + 2, 1, 1, 5).getValues();
  } else {
    data = sheet.getRange(2, 1, lastRow - 1, 5).getValues();
  }

  var users = [];
  for (var i = 0; i < data.length; i++) {
    var row = data[i];
    var username = String(row[0] || "").trim();
    if (!username) continue;

    var password = String(row[1] || "").trim();
    var role = String(row[2] || "").trim();
    var firmName = String(row[3] || "").trim();
    var permRaw = row[4];
    var permissions = {
      bookingDetails: true,
      indentForm: true,
      bookingOfTicket: true,
      travelCancelled: true,
      getPayment: true,
      tallyEntry: true,
      reports: true,
      userManagement: role.toLowerCase().indexOf("admin") !== -1
    };

    if (permRaw) {
      if (typeof permRaw === "object") {
        permissions = permRaw;
      } else {
        var str = String(permRaw).trim();
        if (str.indexOf("{") === 0) {
          try {
            permissions = JSON.parse(str);
          } catch (e) {
            Logger.log("Error parsing permissions JSON for " + username);
          }
        } else {
          var pList = str.toLowerCase();
          permissions.bookingDetails = pList.indexOf("booking") !== -1 || pList.indexOf("all") !== -1;
          permissions.indentForm = pList.indexOf("indent") !== -1 || pList.indexOf("all") !== -1;
          permissions.bookingOfTicket = pList.indexOf("ticket") !== -1 || pList.indexOf("all") !== -1;
          permissions.travelCancelled = pList.indexOf("travel") !== -1 || pList.indexOf("all") !== -1;
          permissions.getPayment = pList.indexOf("payment") !== -1 || pList.indexOf("all") !== -1;
          permissions.tallyEntry = pList.indexOf("tally") !== -1 || pList.indexOf("all") !== -1;
          permissions.reports = pList.indexOf("report") !== -1 || pList.indexOf("all") !== -1;
          permissions.userManagement = pList.indexOf("user") !== -1 || pList.indexOf("all") !== -1;
        }
      }
    }

    users.push({
      username: username,
      password: profilesOnly ? undefined : password,
      hasPassword: profilesOnly ? Boolean(password) : undefined,
      role: role,
      firmName: firmName,
      permissions: permissions
    });
  }

  return users;
}

/**
 * Action: saveUser / createUser
 */
function handleSaveUser(payload) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = getUsersSheet(ss);

  var username = String(payload.username || "").trim();
  var password = String(payload.password || "").trim();
  var role = String(payload.role || "User").trim();
  var firmName = String(payload.firmName || "All").trim();
  var permissions = payload.permissions || {};
  var permStr = JSON.stringify(permissions);

  if (!username) {
    return { status: "error", message: "Username is required" };
  }

  var lastRow = sheet.getLastRow();
  var rowIndex = -1;

  if (lastRow > 1) {
    var userColValues = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < userColValues.length; i++) {
      if (String(userColValues[i][0]).trim().toLowerCase() === username.toLowerCase()) {
        rowIndex = i + 2;
        break;
      }
    }
  }

  if (rowIndex !== -1) {
    sheet.getRange(rowIndex, 1).setValue(username);
    if (password) sheet.getRange(rowIndex, 2).setValue(password);
    sheet.getRange(rowIndex, 3).setValue(role);
    sheet.getRange(rowIndex, 4).setValue(firmName);
    sheet.getRange(rowIndex, 5).setValue(permStr);
    return {
      status: "success",
      message: "User " + username + " updated successfully",
      user: { username: username, role: role, firmName: firmName, permissions: permissions }
    };
  } else {
    sheet.appendRow([username, password, role, firmName, permStr]);
    return {
      status: "success",
      message: "User " + username + " created successfully",
      user: { username: username, role: role, firmName: firmName, permissions: permissions }
    };
  }
}

/**
 * Action: getData
 * Returns all raw rows (54 columns) from the FMS sheet
 */
function handleGetData() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_FMS);
  if (!sheet) {
    setupSheet();
    sheet = ss.getSheetByName(SHEET_FMS);
  }

  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];

  var range = sheet.getRange(2, 1, lastRow - 1, Math.min(sheet.getMaxColumns(), 54));
  var rows = range.getValues();

  var timeZone = Session.getScriptTimeZone() || "Asia/Kolkata";
  var cleanRows = rows.map(function(row) {
    // Pad to 54 columns if needed
    while (row.length < 54) {
      row.push("");
    }
    return row.map(function(cell) { return serializeBookingCell(cell, timeZone); });
  });

  return cleanRows;
}

// Keep the stage markers in every view for the shared navigation counts.
var BOOKING_SUMMARY_COLUMNS = [0, 1, 15, 27, 34, 36, 45, 50];
var BOOKING_VIEW_COLUMNS = {
  sidebar: [],
  dashboard: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
  bookings: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 31, 39, 48],
  indent: [2, 3, 4, 5, 6, 7, 8, 17, 18, 19, 20, 21, 22, 23, 24, 25],
  ticket: [2, 3, 5, 7, 8, 11, 17, 18, 19, 20, 21, 23, 29, 30, 31, 32],
  travel: [2, 3, 5, 6, 29, 30, 31, 32, 37, 38, 39, 40, 41, 42, 43],
  payment: [2, 3, 31, 39, 40, 47, 48],
  tally: [2, 3, 31, 39, 40, 48, 52, 53],
  reports: [2, 3, 5, 7, 10, 20, 21, 29, 31, 39, 48],
  reportExport: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 17, 20, 21, 22, 24, 29, 30, 31, 39, 40, 41, 43, 47, 48, 52, 53]
};

function serializeBookingCell(value, timeZone) {
  if (value instanceof Date) return Utilities.formatDate(value, timeZone, "yyyy-MM-dd HH:mm");
  return value == null ? "" : value;
}

function handleGetBookingList(view) {
  if (!Object.prototype.hasOwnProperty.call(BOOKING_VIEW_COLUMNS, view)) throw new Error("Unknown booking view");
  var columns = BOOKING_SUMMARY_COLUMNS.concat(BOOKING_VIEW_COLUMNS[view]).sort(function(a, b) { return a - b; });
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_FMS);
  var lastRow = sheet ? sheet.getLastRow() : 1;
  if (lastRow <= 1) return { columns: columns, rows: [] };

  // Bridge small gaps to reduce Sheets service calls. Only projected cells go to the client.
  var groups = [];
  var maxColumns = sheet.getMaxColumns();
  columns.forEach(function(column, index) {
    if (column >= maxColumns) return;
    var group = groups[groups.length - 1];
    if (group && column - group.last <= 3) {
      group.last = column;
      group.cells.push({ column: column, index: index });
    } else {
      groups.push({ first: column, last: column, cells: [{ column: column, index: index }] });
    }
  });
  var timeZone = Session.getScriptTimeZone() || "Asia/Kolkata";
  var rows = Array.from({ length: lastRow - 1 }, function() { return new Array(columns.length).fill(""); });
  groups.forEach(function(group) {
    var values = sheet.getRange(2, group.first + 1, rows.length, group.last - group.first + 1).getValues();
    values.forEach(function(cells, index) {
      group.cells.forEach(function(cell) {
        rows[index][cell.index] = serializeBookingCell(cells[cell.column - group.first], timeZone);
      });
    });
  });
  return {
    columns: columns,
    // Keep template headings for clients that need to locate the first booking.
    rows: rows.filter(function(row, index) { return index < 5 || String(row[1]).trim() !== ""; })
  };
}

function findBookingRow(sheet, bookingNo) {
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1 || !bookingNo) return null;
  var range = sheet.getRange(2, 2, lastRow - 1, 1);
  var match = range.createTextFinder(String(bookingNo)).matchEntireCell(true).matchCase(true).findNext();
  if (match) return match;
  var index = range.getValues().findIndex(function(row) { return String(row[0]).trim() === bookingNo; });
  return index < 0 ? null : sheet.getRange(index + 2, 2);
}

function handleGetBooking(bookingNo) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_FMS);
  var match = sheet && findBookingRow(sheet, bookingNo);
  if (!match) return { status: "error", message: "Booking not found" };
  var row = sheet.getRange(match.getRow(), 1, 1, Math.min(54, sheet.getMaxColumns())).getValues()[0];
  var timeZone = Session.getScriptTimeZone() || "Asia/Kolkata";
  return { row: row.map(function(value) { return serializeBookingCell(value, timeZone); }) };
}

/**
 * Action: createBooking
 * Appends the initial booking fields (cols 0-13)
 */
function handleCreateBooking(payload) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_FMS);
  if (!sheet) {
    setupSheet();
    sheet = ss.getSheetByName(SHEET_FMS);
  }

  var newRow = new Array(14).fill("");
  var timestamp = formatCurrentDateTime();

  newRow[0] = timestamp;
  newRow[1] = payload.bookingNo || "";
  newRow[2] = payload.firmName || "";
  newRow[3] = payload.headTraveler || "";
  newRow[4] = payload.otherTravelers || "";
  newRow[5] = payload.flightDate || "";
  newRow[6] = payload.flightTime || "";
  newRow[7] = payload.noOfTickets || 1;
  newRow[8] = payload.typeOfBooking || "Flight";
  newRow[9] = payload.bookedBy || "";
  newRow[10] = payload.agentName || "";
  newRow[11] = payload.agentRate || "";
  newRow[12] = payload.selfName || "";
  newRow[13] = payload.selfRate || "";

  sheet.appendRow(newRow);

  return {
    status: "success",
    message: "Booking " + payload.bookingNo + " created successfully",
    bookingNo: payload.bookingNo,
    timestamp: timestamp
  };
}

/**
 * Action: updateActual
 * Updates specific stage columns by bookingNo (col index 1)
 */
function handleUpdateActual(payload) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_FMS);
  if (!sheet) {
    return { status: "error", message: "FMS sheet not found" };
  }

  var bookingNo = String(payload.bookingNo || "").trim();
  var stage = Number(payload.stage);
  if (!bookingNo) {
    return { status: "error", message: "bookingNo is required" };
  }

  if (stage < 1 || stage > 5 || stage % 1 !== 0 || !isFinite(stage)) {
    return { status: "error", message: "Invalid stage: " + stage };
  }

  var match = findBookingRow(sheet, bookingNo);
  if (!match) return { status: "error", message: "Booking " + bookingNo + " not found in sheet" };
  var rowIndex = match.getRow();
  var timestamp = formatCurrentDateTime();
  var timestampColumns = [16, 28, 35, 46, 51];
  var startColumns = [18, 30, 37, 48, 53];
  var values;

  if (stage === 1) {
    values = [
      payload.trpNo || "", payload.personName || "", payload.noOfPersons || 1,
      payload.from || "", payload.to || "", payload.typeOfTravel || "",
      payload.departureDate || "", payload.reason || ""
    ];
    if (payload.uploadedFileUrl) values.push(payload.uploadedFileUrl);
  } else if (stage === 2) {
    values = [payload.travelsName || "", payload.perTicketAmount || 0, payload.totalAmount || 0, payload.status || "Confirmed"];
  } else if (stage === 3) {
    var billUrl = payload.copyOfBillUrl || sheet.getRange(rowIndex, 43).getValue();
    values = [
      payload.statusOfTravel || "Travelled", payload.travelsName || "",
      payload.perTicketAmount || 0, payload.totalAmount || 0, payload.billNumber || "",
      payload.typeOfBill || "", billUrl, payload.charges || 0
    ];
  } else if (stage === 4) {
    values = [payload.status2 || "Received", payload.amountPaid || 0];
  } else {
    values = [payload.status3 || "Completed", payload.remark || ""];
  }

  // Keep the timestamp unchanged if the field write fails.
  sheet.getRange(rowIndex, startColumns[stage - 1], 1, values.length).setValues([values]);
  sheet.getRange(rowIndex, timestampColumns[stage - 1]).setValue(timestamp);

  return {
    status: "success",
    message: "Stage " + stage + " updated successfully for " + bookingNo,
    bookingNo: bookingNo,
    stage: stage,
    timestamp: timestamp
  };
}

/**
 * Action: uploadFile
 * Saves base64 encoded file into Google Drive and returns shareable URL
 */
function handleUploadFile(payload) {
  var base64 = payload.base64;
  var mimeType = payload.mimeType || "application/octet-stream";
  var fileName = payload.fileName || ("Upload_" + Date.now());
  var bookingNo = payload.bookingNo || "GENERAL";
  var stage = payload.stage || 1;

  if (!base64) {
    return { status: "error", message: "base64 content is required" };
  }

  // Get or create dedicated Google Drive folder
  var folders = DriveApp.getFoldersByName(UPLOADS_FOLDER_NAME);
  var folder = folders.hasNext() ? folders.next() : DriveApp.createFolder(UPLOADS_FOLDER_NAME);

  // Decode and save file
  var decodedBytes = Utilities.base64Decode(base64);
  var blob = Utilities.newBlob(decodedBytes, mimeType, bookingNo + "_Stage" + stage + "_" + fileName);
  var file = folder.createFile(blob);

  // Allow anyone with link to view the document
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  var fileUrl = file.getUrl();

  // If bookingNo exists, update the corresponding file URL column in the sheet
  if (bookingNo) {
    try {
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      var sheet = ss.getSheetByName(SHEET_FMS);
      if (sheet) {
        var lastRow = sheet.getLastRow();
        if (lastRow > 1) {
          var bookingColValues = sheet.getRange(2, 2, lastRow - 1, 1).getValues();
          for (var i = 0; i < bookingColValues.length; i++) {
            if (String(bookingColValues[i][0]).trim() === bookingNo) {
              var rIdx = i + 2;
              if (Number(stage) === 1) {
                sheet.getRange(rIdx, 26).setValue(fileUrl); // col 25 Uploaded File URL
              } else if (Number(stage) === 3) {
                sheet.getRange(rIdx, 43).setValue(fileUrl); // col 42 Copy of Bill URL
              }
              break;
            }
          }
        }
      }
    } catch (e) {
      Logger.log("Could not auto-write file URL to sheet: " + e.toString());
    }
  }

  return {
    status: "success",
    url: fileUrl,
    fileUrl: fileUrl,
    fileName: fileName,
    message: "File uploaded successfully to Drive"
  };
}
