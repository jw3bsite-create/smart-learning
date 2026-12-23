/* Leerer Stapel beim Verlassen des Editors (19.12.2026). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { istLeererStapel } from "../src/core/model.js";

test("Neuer Stapel ohne Karten ist leer", () => {
  assert.equal(istLeererStapel({ title: "Neuer Stapel" }, []), true);
  assert.equal(istLeererStapel({ title: "" }, [{ term: " ", definition: "" }]), true);
});

test("Name, Beschreibung, Karte, Bild, Abschnitt oder Entwurf: nicht leer", () => {
  assert.equal(istLeererStapel({ title: "Bio" }, []), false);
  assert.equal(istLeererStapel({ title: "Neuer Stapel", description: "x" }, []), false);
  assert.equal(istLeererStapel({ title: "Neuer Stapel" }, [{ term: "a", definition: "" }]), false);
  assert.equal(istLeererStapel({ title: "Neuer Stapel" }, [{ term: "", definition: "", termImage: "m1" }]), false);
  assert.equal(istLeererStapel({ title: "Neuer Stapel" }, [{ term: "", definition: "nur hinten" }]), false);
  assert.equal(istLeererStapel({ title: "Neuer Stapel", abschnitte: [{ id: "a" }] }, []), false);
  assert.equal(istLeererStapel({ title: "Neuer Stapel" }, [], 2), false);
});

test("Gelöschte Karten zählen nicht, gelöschter Stapel nie", () => {
  assert.equal(istLeererStapel({ title: "Neuer Stapel" }, [{ term: "a", deleted: true }]), true);
  assert.equal(istLeererStapel({ title: "Neuer Stapel", deleted: true }, []), false);
});
