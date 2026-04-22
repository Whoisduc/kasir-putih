import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "./config";

export const USER_ROLES = {
  OWNER: "owner",
  EMPLOYEE: "employee",
};

export const SHIFT_STATUS = {
  NOT_STARTED: "not_started",
  OPEN: "open",
  CLOSING_REQUESTED: "closing_requested",
  CLOSED: "closed",
};

export const CLOSING_STATUS = {
  PENDING: "pending",
  APPROVED: "approved",
  REJECTED: "rejected",
};

const PRODUCTS_COLLECTION = "products";
const APP_SETTINGS_COLLECTION = "app_settings";
const SHIFT_DOC_ID = "shift";
const TRANSACTIONS_COLLECTION = "transactions";
const CLOSING_REQUESTS_COLLECTION = "closing_requests";

export async function seedDefaultProducts(products) {
  const snapshot = await getDocs(collection(db, PRODUCTS_COLLECTION));

  if (!snapshot.empty) {
    return;
  }

  for (const product of products) {
    const productRef = doc(collection(db, PRODUCTS_COLLECTION));
    await setDoc(productRef, {
      ...product,
      stock: product.stock ?? 0,
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
}

export function subscribeProducts(callback) {
  const q = query(collection(db, PRODUCTS_COLLECTION), orderBy("name"));

  return onSnapshot(q, (snapshot) => {
    const products = snapshot.docs.map((docItem) => ({
      id: docItem.id,
      ...docItem.data(),
    }));
    callback(products);
  });
}

export async function updateProductStock(productId, stock) {
  const productRef = doc(db, PRODUCTS_COLLECTION, productId);

  await updateDoc(productRef, {
    stock: Number(stock),
    updatedAt: serverTimestamp(),
  });
}

export async function createProduct(product) {
  await addDoc(collection(db, PRODUCTS_COLLECTION), {
    name: product.name,
    price: Number(product.price),
    icon: product.icon || "🍽️",
    desc: product.desc || "",
    category: product.category || "Snack",
    stock: Number(product.stock ?? 0),
    isActive: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function updateProduct(productId, product) {
  const productRef = doc(db, PRODUCTS_COLLECTION, productId);

  await updateDoc(productRef, {
    name: product.name,
    price: Number(product.price),
    icon: product.icon || "🍽️",
    desc: product.desc || "",
    category: product.category || "Snack",
    stock: Number(product.stock ?? 0),
    updatedAt: serverTimestamp(),
  });
}

export async function toggleProductActive(productId, isActive) {
  const productRef = doc(db, PRODUCTS_COLLECTION, productId);

  await updateDoc(productRef, {
    isActive,
    updatedAt: serverTimestamp(),
  });
}

export async function getShiftStatus() {
  const shiftRef = doc(db, APP_SETTINGS_COLLECTION, SHIFT_DOC_ID);
  const shiftSnap = await getDoc(shiftRef);

  if (!shiftSnap.exists()) {
    const defaultShift = {
      status: SHIFT_STATUS.NOT_STARTED,
      openedBy: null,
      openedByName: null,
      startedAt: null,
      updatedAt: serverTimestamp(),
    };

    await setDoc(shiftRef, defaultShift);

    return {
      id: SHIFT_DOC_ID,
      ...defaultShift,
    };
  }

  return {
    id: shiftSnap.id,
    ...shiftSnap.data(),
  };
}

export function subscribeShiftStatus(callback) {
  const shiftRef = doc(db, APP_SETTINGS_COLLECTION, SHIFT_DOC_ID);

  return onSnapshot(shiftRef, async (snapshot) => {
    if (!snapshot.exists()) {
      const defaultShift = {
        status: SHIFT_STATUS.NOT_STARTED,
        openedBy: null,
        openedByName: null,
        startedAt: null,
        updatedAt: serverTimestamp(),
      };

      await setDoc(shiftRef, defaultShift);

      callback({
        id: SHIFT_DOC_ID,
        ...defaultShift,
      });
      return;
    }

    callback({
      id: snapshot.id,
      ...snapshot.data(),
    });
  });
}

export async function openShift(user) {
  const shiftRef = doc(db, APP_SETTINGS_COLLECTION, SHIFT_DOC_ID);

  await setDoc(
    shiftRef,
    {
      status: SHIFT_STATUS.OPEN,
      openedBy: user?.uid ?? null,
      openedByName: user?.name ?? "Owner",
      startedAt: serverTimestamp(),
      closedAt: null,
      closedBy: null,
      closedByName: null,
      closingRequestedBy: null,
      closingRequestedByName: null,
      closingRequestedAt: null,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function closeShift(user) {
  const shiftRef = doc(db, APP_SETTINGS_COLLECTION, SHIFT_DOC_ID);

  await setDoc(
    shiftRef,
    {
      status: SHIFT_STATUS.CLOSED,
      closedBy: user?.uid ?? null,
      closedByName: user?.name ?? "Owner",
      closedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function requestClosing(user, note = "") {
  const shiftRef = doc(db, APP_SETTINGS_COLLECTION, SHIFT_DOC_ID);

  await setDoc(
    shiftRef,
    {
      status: SHIFT_STATUS.CLOSING_REQUESTED,
      closingRequestedBy: user?.uid ?? null,
      closingRequestedByName: user?.name ?? "Karyawan",
      closingRequestedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  await addDoc(collection(db, CLOSING_REQUESTS_COLLECTION), {
    shiftStatusBeforeClosing: SHIFT_STATUS.OPEN,
    requestedBy: user?.uid ?? null,
    requestedByName: user?.name ?? "Karyawan",
    status: CLOSING_STATUS.PENDING,
    note,
    requestedAt: serverTimestamp(),
    approvedBy: null,
    approvedByName: null,
    approvedAt: null,
    rejectedBy: null,
    rejectedByName: null,
    rejectedAt: null,
  });
}

export function subscribeClosingRequests(callback) {
  const q = query(
    collection(db, CLOSING_REQUESTS_COLLECTION),
    orderBy("requestedAt", "desc")
  );

  return onSnapshot(q, (snapshot) => {
    const requests = snapshot.docs.map((docItem) => ({
      id: docItem.id,
      ...docItem.data(),
    }));
    callback(requests);
  });
}

export async function approveClosingRequest(requestId, ownerUser) {
  const requestRef = doc(db, CLOSING_REQUESTS_COLLECTION, requestId);
  const shiftRef = doc(db, APP_SETTINGS_COLLECTION, SHIFT_DOC_ID);

  await setDoc(
    requestRef,
    {
      status: CLOSING_STATUS.APPROVED,
      approvedBy: ownerUser?.uid ?? null,
      approvedByName: ownerUser?.name ?? "Owner",
      approvedAt: serverTimestamp(),
    },
    { merge: true }
  );

  await setDoc(
    shiftRef,
    {
      status: SHIFT_STATUS.CLOSED,
      closedBy: ownerUser?.uid ?? null,
      closedByName: ownerUser?.name ?? "Owner",
      closedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function rejectClosingRequest(requestId, ownerUser) {
  const requestRef = doc(db, CLOSING_REQUESTS_COLLECTION, requestId);
  const shiftRef = doc(db, APP_SETTINGS_COLLECTION, SHIFT_DOC_ID);

  await setDoc(
    requestRef,
    {
      status: CLOSING_STATUS.REJECTED,
      rejectedBy: ownerUser?.uid ?? null,
      rejectedByName: ownerUser?.name ?? "Owner",
      rejectedAt: serverTimestamp(),
    },
    { merge: true }
  );

  await setDoc(
    shiftRef,
    {
      status: SHIFT_STATUS.OPEN,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export function subscribeTransactions(callback, options = {}) {
  let q;

  if (options.cashierId) {
    q = query(
      collection(db, TRANSACTIONS_COLLECTION),
      where("cashierId", "==", options.cashierId)
    );
  } else {
    q = query(
      collection(db, TRANSACTIONS_COLLECTION),
      orderBy("createdAt", "desc")
    );
  }

  return onSnapshot(
    q,
    (snapshot) => {
      const transactions = snapshot.docs.map((docItem) => ({
        id: docItem.id,
        ...docItem.data(),
      }));

      transactions.sort((a, b) => {
        const aTime = a.createdAt?.seconds || 0;
        const bTime = b.createdAt?.seconds || 0;
        return bTime - aTime;
      });

      callback(transactions);
    },
    (error) => {
      console.error("Gagal subscribe transactions:", error);
      callback([]);
    }
  );
}

export function subscribeAllTransactions(callback) {
  const q = query(
    collection(db, TRANSACTIONS_COLLECTION),
    orderBy("createdAt", "desc")
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const transactions = snapshot.docs.map((docItem) => ({
        id: docItem.id,
        ...docItem.data(),
      }));

      callback(transactions);
    },
    (error) => {
      console.error("Gagal subscribe semua transaksi:", error);
      callback([]);
    }
  );
}

export function getTodaySummaryFromTransactions(transactions = []) {
  const today = new Date();

  const isSameDay = (timestamp) => {
    if (!timestamp?.toDate) return false;
    const date = timestamp.toDate();

    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  };

  const todayTransactions = transactions.filter((trx) => isSameDay(trx.createdAt));

  let totalSales = 0;
  let totalCash = 0;
  let totalQris = 0;
  let totalTransactions = todayTransactions.length;

  const productMap = {};

  todayTransactions.forEach((trx) => {
    const trxTotal = Number(trx.total ?? 0);
    totalSales += trxTotal;

    if (trx.paymentMethod === "cash") {
      totalCash += trxTotal;
    }

    if (trx.paymentMethod === "qris") {
      totalQris += trxTotal;
    }

    (trx.items || []).forEach((item) => {
      if (!productMap[item.name]) {
        productMap[item.name] = 0;
      }

      productMap[item.name] += Number(item.qty ?? 0);
    });
  });

  const topProducts = Object.entries(productMap)
    .map(([name, qty]) => ({ name, qty }))
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 5);

  return {
    totalSales,
    totalCash,
    totalQris,
    totalTransactions,
    topProducts,
    todayTransactions,
  };
}

export function getFilteredTransactionSummary(transactions = [], period = "daily") {
  const now = new Date();

  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfWeek = new Date(startOfDay);
  const day = startOfWeek.getDay();
  const diffToMonday = day === 0 ? 6 : day - 1;
  startOfWeek.setDate(startOfWeek.getDate() - diffToMonday);

  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfYear = new Date(now.getFullYear(), 0, 1);

  const getStartDate = () => {
    switch (period) {
      case "daily":
        return startOfDay;
      case "weekly":
        return startOfWeek;
      case "monthly":
        return startOfMonth;
      case "yearly":
        return startOfYear;
      default:
        return startOfDay;
    }
  };

  const startDate = getStartDate();

  const filteredTransactions = transactions.filter((trx) => {
    if (!trx.createdAt?.toDate) return false;
    const trxDate = trx.createdAt.toDate();
    return trxDate >= startDate && trxDate <= now;
  });

  let totalSales = 0;
  let totalCash = 0;
  let totalQris = 0;
  let totalItemsSold = 0;
  const totalTransactions = filteredTransactions.length;

  const productMap = {};

  filteredTransactions.forEach((trx) => {
    const trxTotal = Number(trx.total ?? 0);
    totalSales += trxTotal;

    if (trx.paymentMethod === "cash") {
      totalCash += trxTotal;
    }

    if (trx.paymentMethod === "qris") {
      totalQris += trxTotal;
    }

    (trx.items || []).forEach((item) => {
      const qty = Number(item.qty ?? 0);
      totalItemsSold += qty;

      if (!productMap[item.name]) {
        productMap[item.name] = {
          name: item.name,
          qty: 0,
          revenue: 0,
        };
      }

      productMap[item.name].qty += qty;
      productMap[item.name].revenue += Number(item.subtotal ?? 0);
    });
  });

  const topProducts = Object.values(productMap)
    .sort((a, b) => {
      if (b.qty !== a.qty) return b.qty - a.qty;
      return b.revenue - a.revenue;
    })
    .slice(0, 5);

  return {
    period,
    totalSales,
    totalCash,
    totalQris,
    totalItemsSold,
    totalTransactions,
    topProducts,
    filteredTransactions,
  };
}

export function getAnalyticsSummary(transactions = [], filters = {}) {
  const {
    customType = "date",
    startDate = "",
    endDate = "",
    startMonth = "",
    endMonth = "",
    selectedYear = "",
  } = filters;

  let start = null;
  let end = null;
  let label = "Semua Data";

  if (customType === "date") {
    if (startDate && endDate) {
      start = new Date(`${startDate}T00:00:00`);
      end = new Date(`${endDate}T23:59:59`);
      label = `${startDate} s/d ${endDate}`;
    } else {
      start = null;
      end = null;
      label = "Semua Data";
    }
  }

  if (customType === "month") {
    if (startMonth && endMonth) {
      const [startYearVal, startMonthVal] = startMonth.split("-").map(Number);
      const [endYearVal, endMonthVal] = endMonth.split("-").map(Number);

      start = new Date(startYearVal, startMonthVal - 1, 1, 0, 0, 0);
      end = new Date(endYearVal, endMonthVal, 0, 23, 59, 59);
      label = `${startMonth} s/d ${endMonth}`;
    } else {
      start = null;
      end = null;
      label = "Semua Data";
    }
  }

  if (customType === "year") {
    if (selectedYear) {
      const year = Number(selectedYear);
      start = new Date(year, 0, 1, 0, 0, 0);
      end = new Date(year, 11, 31, 23, 59, 59);
      label = `Tahun ${selectedYear}`;
    } else {
      start = null;
      end = null;
      label = "Semua Data";
    }
  }

  const filteredTransactions = transactions.filter((trx) => {
    if (!trx.createdAt?.toDate) return false;

    if (!start || !end) return true;

    const trxDate = trx.createdAt.toDate();
    return trxDate >= start && trxDate <= end;
  });

  let totalSales = 0;
  let totalCash = 0;
  let totalQris = 0;
  let totalItemsSold = 0;
  const totalTransactions = filteredTransactions.length;

  const productMap = {};

  filteredTransactions.forEach((trx) => {
    const trxTotal = Number(trx.total ?? 0);
    totalSales += trxTotal;

    if (trx.paymentMethod === "cash") totalCash += trxTotal;
    if (trx.paymentMethod === "qris") totalQris += trxTotal;

    (trx.items || []).forEach((item) => {
      const qty = Number(item.qty ?? 0);
      totalItemsSold += qty;

      if (!productMap[item.name]) {
        productMap[item.name] = {
          name: item.name,
          qty: 0,
          revenue: 0,
        };
      }

      productMap[item.name].qty += qty;
      productMap[item.name].revenue += Number(item.subtotal ?? 0);
    });
  });

  const topProducts = Object.values(productMap)
    .sort((a, b) => {
      if (b.qty !== a.qty) return b.qty - a.qty;
      return b.revenue - a.revenue;
    })
    .slice(0, 5);

  return {
    label,
    totalSales,
    totalCash,
    totalQris,
    totalItemsSold,
    totalTransactions,
    topProducts,
    filteredTransactions,
  };
}

export async function createTransactionWithStock({
  cart,
  total,
  totalItems,
  paymentMethod,
  user,
}) {
  await runTransaction(db, async (transaction) => {
    const productRefs = cart.map((item) => doc(db, PRODUCTS_COLLECTION, item.id));
    const shiftRef = doc(db, APP_SETTINGS_COLLECTION, SHIFT_DOC_ID);

    // SEMUA READ DULU
    const productDocs = await Promise.all(
      productRefs.map((productRef) => transaction.get(productRef))
    );
    const shiftDoc = await transaction.get(shiftRef);

    if (!shiftDoc.exists()) {
      throw new Error("Shift belum dibuat.");
    }

    const shiftData = shiftDoc.data();

    if (shiftData.status !== SHIFT_STATUS.OPEN) {
      throw new Error("Shift belum dibuka. Transaksi tidak dapat diproses.");
    }

    // VALIDASI STOK
    for (let i = 0; i < cart.length; i += 1) {
      const cartItem = cart[i];
      const productDoc = productDocs[i];

      if (!productDoc.exists()) {
        throw new Error(`Produk ${cartItem.name} tidak ditemukan.`);
      }

      const productData = productDoc.data();
      const currentStock = Number(productData.stock ?? 0);

      if (currentStock < cartItem.qty) {
        throw new Error(`Stok ${cartItem.name} tidak cukup.`);
      }
    }

    // BARU WRITE
    for (let i = 0; i < cart.length; i += 1) {
      const cartItem = cart[i];
      const productDoc = productDocs[i];
      const productData = productDoc.data();
      const currentStock = Number(productData.stock ?? 0);

      transaction.update(productRefs[i], {
        stock: currentStock - cartItem.qty,
        updatedAt: serverTimestamp(),
      });
    }

    const transactionRef = doc(collection(db, TRANSACTIONS_COLLECTION));

    transaction.set(transactionRef, {
      cashierId: user?.uid ?? null,
      cashierName: user?.name ?? "Karyawan",
      items: cart.map((item) => ({
        id: item.id,
        name: item.name,
        price: item.price,
        qty: item.qty,
        subtotal: item.subtotal,
      })),
      total,
      totalItems,
      paymentMethod,
      shiftStatus: shiftData.status,
      createdAt: serverTimestamp(),
    });
  });
}