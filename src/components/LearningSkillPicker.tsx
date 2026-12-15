"use client";

import { useState } from "react";
import type { LearningCatalog, LearningSkill } from "@/lib/types";

export function LearningSkillPicker({
  catalog,
  selectedSkillIds,
  onSelectSkill,
}: {
  catalog: LearningCatalog;
  selectedSkillIds: string[];
  onSelectSkill: (skill: LearningSkill) => void;
}) {
  const [categoryId, setCategoryId] = useState(
    catalog.categories[0]?.id ?? ""
  );
  const selectedCategory = catalog.categories.find(
    (category) => category.id === categoryId
  );

  return (
    <div className="mt-3 rounded-[6px] border border-[#E5E7EB] bg-white p-3">
      {catalog.categories.length > 0 ? (
        <>
          <label className="block text-xs font-semibold text-[#475569]">
            Browse the skill catalog
            <select
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
              className="mt-1 block w-full rounded-[6px] border border-[#E5E7EB] bg-[#FAF9F6] px-3 py-2 text-sm text-[#191D1F] focus:border-[#0F8014] focus:outline-none"
            >
              {catalog.categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>

          {selectedCategory?.skills.length ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {selectedCategory.skills.map((skill) => {
                const selected = selectedSkillIds.includes(skill.id);
                return (
                  <button
                    key={skill.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onSelectSkill(skill)}
                    className={`rounded-[6px] border px-2.5 py-1 text-xs font-medium transition-colors ${
                      selected
                        ? "border-[#0F8014] bg-emerald-50 text-[#0C6506]"
                        : "border-[#E5E7EB] bg-[#FAF9F6] text-[#475569] hover:border-[#0F8014] hover:text-[#191D1F]"
                    }`}
                  >
                    {skill.name}
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="mt-3 text-xs text-[#64748B]">
              No active skills in this category yet.
            </p>
          )}
        </>
      ) : (
        <p role="status" className="text-xs text-[#64748B]">
          {catalog.status === "migration-required"
            ? "The database skill catalog is not installed yet. Apply migration 004 to enable categories; you can still add skills by name below."
            : catalog.status === "local-demo"
              ? "The local demo does not include the database skill catalog. You can still add skills by name below."
              : "No active categories are available yet. You can still add a skill by name below."}
        </p>
      )}
    </div>
  );
}
