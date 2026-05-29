import { beforeEach, describe, expect, it } from "vitest"
import { localStorageAdapter } from "./local-storage"

const STORAGE_KEY = "words-and-words-documents"

describe("localStorageAdapter", () => {
  beforeEach(() => {
    localStorage.clear()
  })

  describe("create", () => {
    it("creates a document with sensible defaults", async () => {
      const doc = await localStorageAdapter.create("My Doc", "<p>hi</p>")

      expect(doc.id).toMatch(/^doc_/)
      expect(doc.title).toBe("My Doc")
      expect(doc.content).toBe("<p>hi</p>")
      expect(doc.font).toBe("system")
      expect(doc.variables).toEqual([])
      expect(doc.comments).toEqual([])
      expect(doc.createdAt).toBeInstanceOf(Date)
      expect(doc.updatedAt).toBeInstanceOf(Date)
    })

    it("defaults content to an empty string", async () => {
      const doc = await localStorageAdapter.create("Empty")
      expect(doc.content).toBe("")
    })

    it("persists the document so it can be read back", async () => {
      const created = await localStorageAdapter.create("Persisted")
      const fetched = await localStorageAdapter.get(created.id)
      expect(fetched?.id).toBe(created.id)
    })
  })

  describe("get", () => {
    it("returns null for an unknown id", async () => {
      expect(await localStorageAdapter.get("nope")).toBeNull()
    })

    it("revives date fields as Date objects after reload", async () => {
      const created = await localStorageAdapter.create("Dates")
      // get() reads back through JSON, exercising the date revival path
      const fetched = await localStorageAdapter.get(created.id)
      expect(fetched?.createdAt).toBeInstanceOf(Date)
      expect(fetched?.updatedAt).toBeInstanceOf(Date)
    })
  })

  describe("update", () => {
    it("merges provided fields and bumps updatedAt", async () => {
      const created = await localStorageAdapter.create("Before", "<p>old</p>")

      const updated = await localStorageAdapter.update(created.id, {
        title: "After",
        content: "<p>new</p>",
      })

      expect(updated.title).toBe("After")
      expect(updated.content).toBe("<p>new</p>")
      expect(updated.updatedAt.getTime()).toBeGreaterThanOrEqual(
        created.updatedAt.getTime(),
      )
    })

    it("persists a title update (regression: title was never saved)", async () => {
      const created = await localStorageAdapter.create("Original")
      await localStorageAdapter.update(created.id, { title: "Renamed" })

      const fetched = await localStorageAdapter.get(created.id)
      expect(fetched?.title).toBe("Renamed")
    })

    it("leaves unspecified fields untouched", async () => {
      const created = await localStorageAdapter.create("Keep", "<p>body</p>")
      const updated = await localStorageAdapter.update(created.id, {
        title: "New title",
      })
      expect(updated.content).toBe("<p>body</p>")
    })

    it("throws when the document does not exist", async () => {
      await expect(
        localStorageAdapter.update("missing", { title: "x" }),
      ).rejects.toThrow(/not found/)
    })
  })

  describe("list", () => {
    it("returns metadata sorted by updatedAt descending", async () => {
      const a = await localStorageAdapter.create("A")
      const b = await localStorageAdapter.create("B")

      // Touch A so it becomes the most recently updated
      await localStorageAdapter.update(a.id, { content: "<p>touched</p>" })

      const list = await localStorageAdapter.list()
      expect(list.map(d => d.id)).toEqual([a.id, b.id])
      // metadata only — no content/variables/comments
      expect(list[0]).not.toHaveProperty("content")
    })

    it("returns an empty array when nothing is stored", async () => {
      expect(await localStorageAdapter.list()).toEqual([])
    })

    it("recovers gracefully from corrupted storage", async () => {
      localStorage.setItem(STORAGE_KEY, "{ not valid json")
      expect(await localStorageAdapter.list()).toEqual([])
    })
  })

  describe("delete", () => {
    it("removes a document", async () => {
      const doc = await localStorageAdapter.create("Doomed")
      await localStorageAdapter.delete(doc.id)
      expect(await localStorageAdapter.get(doc.id)).toBeNull()
    })

    it("is a no-op for an unknown id", async () => {
      const doc = await localStorageAdapter.create("Safe")
      await localStorageAdapter.delete("missing")
      expect(await localStorageAdapter.get(doc.id)).not.toBeNull()
    })
  })
})
