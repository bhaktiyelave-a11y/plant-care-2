import test from "node:test";
import assert from "node:assert/strict";
import {
  addDaysToDateString,
  computeDashboardStats,
  daysBetweenDateStrings,
  filterLibraryPlants,
  filterPlants,
  getWateringStatus,
  validatePlantInput,
  validateRegistration,
} from "./plantLogic";
import { generateCodeFile } from "./codeGenerator";
import type { FertilizerSchedule, LibraryPlant, Plant, WateringSchedule } from "../types/plant";

const samplePlants: Plant[] = [
  {
    id: "p1",
    name: "Living Room Monstera",
    photoUrl: "/img/m.jpg",
    category: "Indoor Plants",
    plantingDate: "2026-01-10",
    location: "East Window",
    soilType: "Peat-free mix",
    sunlight: "Bright Indirect",
    wateringFrequencyDays: 7,
    healthStatus: "Healthy",
    createdAt: "2026-01-10T00:00:00Z",
  },
  {
    id: "p2",
    name: "Study Snake Plant",
    photoUrl: "/img/s.jpg",
    category: "Succulents",
    plantingDate: "2025-11-02",
    location: "Bookshelf",
    soilType: "Cactus mix",
    sunlight: "Indirect Light",
    wateringFrequencyDays: 14,
    healthStatus: "Needs Attention",
    createdAt: "2025-11-02T00:00:00Z",
  },
];

const sampleWatering: WateringSchedule[] = [
  {
    id: "w1",
    plantId: "p1",
    startDate: "2026-12-17",
    nextWateringDate: "2026-12-24",
    frequencyDays: 7,
    reminderTime: "08:00",
    notes: "Water evenly",
  },
  {
    id: "w2",
    plantId: "p2",
    startDate: "2026-12-09",
    nextWateringDate: "2026-12-23",
    frequencyDays: 14,
    reminderTime: "09:00",
    notes: "Check soil first",
  },
];

const sampleFertilizer: FertilizerSchedule[] = [
  {
    id: "f1",
    plantId: "p1",
    fertilizerName: "Balanced Liquid",
    fertilizerType: "Liquid",
    nextDate: "2026-12-28",
    frequencyDays: 28,
    quantity: "5 ml/L",
    instructions: "Dilute before pouring",
  },
];

test("addDaysToDateString and daysBetweenDateStrings compute calendar offsets accurately", () => {
  assert.equal(addDaysToDateString("2026-12-24", 7), "2026-12-31");
  assert.equal(daysBetweenDateStrings("2026-12-24", "2026-12-28"), 4);
});

test("getWateringStatus identifies Due Today, Overdue, Upcoming, and Completed", () => {
  assert.equal(getWateringStatus(sampleWatering[0], "2026-12-24"), "Due Today");
  assert.equal(getWateringStatus(sampleWatering[1], "2026-12-24"), "Overdue");
  assert.equal(getWateringStatus(sampleWatering[0], "2026-12-20"), "Upcoming");
  assert.equal(
    getWateringStatus(
      { ...sampleWatering[0], nextWateringDate: "2026-12-31", lastCompletedDate: "2026-12-24" },
      "2026-12-24",
    ),
    "Completed",
  );
});

test("computeDashboardStats aggregates plant health and upcoming reminders", () => {
  const stats = computeDashboardStats(samplePlants, sampleWatering, sampleFertilizer, "2026-12-24");
  assert.equal(stats.totalPlants, 2);
  assert.equal(stats.healthyPlants, 1);
  assert.equal(stats.needsAttentionPlants, 1);
  assert.equal(stats.todaysWatering, 2);
  assert.equal(stats.upcomingFertilization, 1);
});

test("filterPlants filters by query, category, and health status", () => {
  assert.equal(filterPlants(samplePlants, "monstera", "All").length, 1);
  assert.equal(filterPlants(samplePlants, "", "Succulents").length, 1);
  assert.equal(filterPlants(samplePlants, "", "All", "Needs Attention").length, 1);
});

test("filterLibraryPlants filters across category and search query", () => {
  const lib: LibraryPlant[] = [
    {
      id: "l1",
      name: "Tulsi",
      scientificName: "Ocimum tenuiflorum",
      category: "Medicinal Plants",
      illustrationKey: "basil",
      description: "Aromatic herb",
      waterRequirements: "Every 2 days",
      wateringFrequencyDays: 2,
      sunlightRequirements: "Full Sun",
      soilRequirements: "Rich mix",
      fertilizerRequirements: "Organic",
      commonDiseases: [],
      careInstructions: [],
    },
  ];
  assert.equal(filterLibraryPlants(lib, "ocimum", "Medicinal Plants").length, 1);
  assert.equal(filterLibraryPlants(lib, "rose", "All").length, 0);
});

test("validateRegistration catches invalid fields and mismatched passwords", () => {
  const errors = validateRegistration({
    fullName: "A",
    email: "bad-email",
    mobile: "123",
    password: "123",
    confirmPassword: "456",
  });
  assert.ok(errors.fullName);
  assert.ok(errors.email);
  assert.ok(errors.mobile);
  assert.ok(errors.password);
  assert.ok(errors.confirmPassword);

  const ok = validateRegistration({
    fullName: "Maya Patel",
    email: "maya@example.com",
    mobile: "9876543210",
    password: "secretPassword",
    confirmPassword: "secretPassword",
  });
  assert.equal(Object.keys(ok).length, 0);
});

test("validatePlantInput enforces required fields and frequency bounds", () => {
  const errors = validatePlantInput({
    name: "",
    location: "",
    soilType: "",
    wateringFrequencyDays: 0,
  });
  assert.ok(errors.name);
  assert.ok(errors.location);
  assert.ok(errors.soilType);
  assert.ok(errors.wateringFrequencyDays);
});

test("generateCodeFile outputs valid JSON, TypeScript, HTML, Arduino, and ICS files", () => {
  const jsonFile = generateCodeFile({
    format: "json",
    plants: samplePlants,
    wateringSchedules: sampleWatering,
    fertilizerSchedules: sampleFertilizer,
    includeComments: true,
    includeSensorThresholds: true,
  });
  assert.ok(jsonFile.filename.endsWith(".json"));
  const parsed = JSON.parse(jsonFile.content);
  assert.equal(parsed.plantCount, 2);
  assert.equal(parsed.plants[1].recommendedMinMoisturePercent, 25);

  const tsFile = generateCodeFile({
    format: "typescript",
    plants: [samplePlants[0]],
    wateringSchedules: sampleWatering,
    fertilizerSchedules: sampleFertilizer,
    includeComments: true,
    includeSensorThresholds: false,
  });
  assert.ok(tsFile.filename.endsWith(".ts"));
  assert.ok(tsFile.content.includes("export const PLANT_COLLECTION"));

  const htmlFile = generateCodeFile({
    format: "html",
    plants: samplePlants,
    wateringSchedules: sampleWatering,
    fertilizerSchedules: sampleFertilizer,
    includeComments: true,
    includeSensorThresholds: true,
  });
  assert.ok(htmlFile.filename.endsWith(".html"));
  assert.ok(htmlFile.content.includes("Living Room Monstera"));

  const inoFile = generateCodeFile({
    format: "arduino",
    plants: [samplePlants[1]],
    wateringSchedules: sampleWatering,
    fertilizerSchedules: sampleFertilizer,
    includeComments: true,
    includeSensorThresholds: true,
  });
  assert.ok(inoFile.filename.endsWith(".ino"));
  assert.ok(inoFile.content.includes("MIN_MOISTURE_PERCENT = 25"));

  const icsFile = generateCodeFile({
    format: "ics",
    plants: samplePlants,
    wateringSchedules: sampleWatering,
    fertilizerSchedules: sampleFertilizer,
    includeComments: false,
    includeSensorThresholds: false,
  });
  assert.ok(icsFile.filename.endsWith(".ics"));
  assert.ok(icsFile.content.includes("BEGIN:VCALENDAR"));
  assert.ok(icsFile.content.includes("SUMMARY:Water Living Room Monstera"));
});
