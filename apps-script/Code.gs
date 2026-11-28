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
      return responseJson(handleGetUsers());
    } else if (action === "getData") {
      return responseJson(handleGetData());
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
function handleGetUsers() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = getUsersSheet(ss);

  var data = sheet.getDataRange().getValues();
  if (data.length <= 1) return [];

  var users = [];
  for (var i = 1; i < data.length; i++) {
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
      password: password,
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
  var lastCol = sheet.getLastColumn();
  if (lastRow <= 1) return [];

  var maxCol = Math.max(lastCol, 54);
  var range = sheet.getRange(2, 1, lastRow - 1, maxCol);
  var rows = range.getValues();

  // Normalize dates to ISO / formatted strings
  var cleanRows = rows.map(function(row) {
    // Pad to 54 columns if needed
    while (row.length < 54) {
      row.push("");
    }
    return row.map(function(cell) {
      if (cell instanceof Date) {
        return Utilities.formatDate(cell, Session.getScriptTimeZone() || "Asia/Kolkata", "yyyy-MM-dd HH:mm");
      }
      return cell === null || cell === undefined ? "" : cell;
    });
  });

  return cleanRows;
}

/**
 * Action: createBooking
 * Appends a new 54-column row (cols 0-13)
 */
function handleCreateBooking(payload) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_FMS);
  if (!sheet) {
    setupSheet();
    sheet = ss.getSheetByName(SHEET_FMS);
  }

  var newRow = new Array(54).fill("");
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
    bookingNo: payload.bookingNo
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

  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) {
    return { status: "error", message: "No data rows in FMS sheet" };
  }

  // Find row matching bookingNo in Column B (index 2 in 1-based index)
  var bookingColValues = sheet.getRange(2, 2, lastRow - 1, 1).getValues();
  var rowIndex = -1;
  for (var i = 0; i < bookingColValues.length; i++) {
    if (String(bookingColValues[i][0]).trim() === bookingNo) {
      rowIndex = i + 2; // 1-based index in sheet
      break;
    }
  }

  if (rowIndex === -1) {
    return { status: "error", message: "Booking " + bookingNo + " not found in sheet" };
  }

  var timestamp = formatCurrentDateTime();

  if (stage === 1) {
    // Stage 1: Indent Form (timestamp col 15, data cols 17-25)
    // In 1-based sheet columns: 16 is col 15, 18 is col 17, etc.
    sheet.getRange(rowIndex, 16).setValue(timestamp); // col 15
    sheet.getRange(rowIndex, 18).setValue(payload.trpNo || ""); // col 17
    sheet.getRange(rowIndex, 19).setValue(payload.personName || ""); // col 18
    sheet.getRange(rowIndex, 20).setValue(payload.noOfPersons || 1); // col 19
    sheet.getRange(rowIndex, 21).setValue(payload.from || ""); // col 20
    sheet.getRange(rowIndex, 22).setValue(payload.to || ""); // col 21
    sheet.getRange(rowIndex, 23).setValue(payload.typeOfTravel || ""); // col 22
    sheet.getRange(rowIndex, 24).setValue(payload.departureDate || ""); // col 23
    sheet.getRange(rowIndex, 25).setValue(payload.reason || ""); // col 24
    if (payload.uploadedFileUrl) {
      sheet.getRange(rowIndex, 26).setValue(payload.uploadedFileUrl); // col 25
    }
  } else if (stage === 2) {
    // Stage 2: Booking of Ticket (timestamp col 27, data cols 29-32)
    // 1-based: 28 is col 27, 30 is col 29, 31 is col 30, 32 is col 31, 33 is col 32
    sheet.getRange(rowIndex, 28).setValue(timestamp); // col 27
    sheet.getRange(rowIndex, 30).setValue(payload.travelsName || ""); // col 29
    sheet.getRange(rowIndex, 31).setValue(payload.perTicketAmount || 0); // col 30
    sheet.getRange(rowIndex, 32).setValue(payload.totalAmount || 0); // col 31
    sheet.getRange(rowIndex, 33).setValue(payload.status || "Confirmed"); // col 32
  } else if (stage === 3) {
    // Stage 3: Travel Completed/Cancelled (timestamp col 34, data cols 36-43)
    // 1-based: 35 is col 34, 37 is col 36, etc.
    sheet.getRange(rowIndex, 35).setValue(timestamp); // col 34
    sheet.getRange(rowIndex, 37).setValue(payload.statusOfTravel || "Travelled"); // col 36
    sheet.getRange(rowIndex, 38).setValue(payload.travelsName || ""); // col 37
    sheet.getRange(rowIndex, 39).setValue(payload.perTicketAmount || 0); // col 38
    sheet.getRange(rowIndex, 40).setValue(payload.totalAmount || 0); // col 39
    sheet.getRange(rowIndex, 41).setValue(payload.billNumber || ""); // col 40
    sheet.getRange(rowIndex, 42).setValue(payload.typeOfBill || ""); // col 41
    if (payload.copyOfBillUrl) {
      sheet.getRange(rowIndex, 43).setValue(payload.copyOfBillUrl); // col 42
    }
    sheet.getRange(rowIndex, 44).setValue(payload.charges || 0); // col 43
  } else if (stage === 4) {
    // Stage 4: Get Payment (timestamp col 45, data cols 47-48)
    // 1-based: 46 is col 45, 48 is col 47, 49 is col 48
    sheet.getRange(rowIndex, 46).setValue(timestamp); // col 45
    sheet.getRange(rowIndex, 48).setValue(payload.status2 || "Received"); // col 47
    sheet.getRange(rowIndex, 49).setValue(payload.amountPaid || 0); // col 48
  } else if (stage === 5) {
    // Stage 5: Tally Entry (timestamp col 50, data cols 52-53)
    // 1-based: 51 is col 50, 53 is col 52, 54 is col 53
    sheet.getRange(rowIndex, 51).setValue(timestamp); // col 50
    sheet.getRange(rowIndex, 53).setValue(payload.status3 || "Completed"); // col 52
    sheet.getRange(rowIndex, 54).setValue(payload.remark || ""); // col 53
  } else {
    return { status: "error", message: "Invalid stage: " + stage };
  }

  return {
    status: "success",
    message: "Stage " + stage + " updated successfully for " + bookingNo,
    bookingNo: bookingNo,
    stage: stage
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
