const now = () => new Date().toISOString()

export const DEMO_USERS = {
  admin: {
    username: "admin",
    password: "admin123",
    name: "Ayesha Khan",
    role: "admin",
  },
}

export function createInitialMachines() {
  const reasons = [
    "Scheduled maintenance",
    "Power fluctuation",
    "Operator break",
    null,
    null,
    "Sensor calibration",
    null,
    null,
    "Network check",
    null,
    "Cleaning cycle",
    null,
  ]

  return Array.from({ length: 12 }, (_, i) => {
    const id = i + 1
    const isOff = [2, 5, 8, 11].includes(id)
    return {
      id,
      code: `M-${String(id).padStart(2, "0")}`,
      name: `Mill ${id}`,
      location: ["Floor A", "Floor B", "Floor C"][i % 3],
      status: isOff ? "OFF" : "ON",
      reason: isOff ? reasons[i] || "Unspecified" : null,
      lastUpdated: now(),
      updatedBy: isOff ? "Ayesha Khan" : "System",
    }
  })
}

export function createInitialLogs() {
  return [
    {
      id: 1,
      machineId: 2,
      machineCode: "M-02",
      action: "OFF",
      reason: "Scheduled maintenance",
      by: "Ayesha Khan",
      at: new Date(Date.now() - 1000 * 60 * 42).toISOString(),
    },
    {
      id: 2,
      machineId: 5,
      machineCode: "M-05",
      action: "OFF",
      reason: "Power fluctuation",
      by: "Ayesha Khan",
      at: new Date(Date.now() - 1000 * 60 * 95).toISOString(),
    },
    {
      id: 3,
      machineId: 8,
      machineCode: "M-08",
      action: "OFF",
      reason: "Network check",
      by: "Ayesha Khan",
      at: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
    },
    {
      id: 4,
      machineId: 11,
      machineCode: "M-11",
      action: "OFF",
      reason: "Cleaning cycle",
      by: "Ayesha Khan",
      at: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
    },
  ]
}
