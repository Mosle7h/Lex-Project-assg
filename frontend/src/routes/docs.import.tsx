import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/docs/import")({
  component: ImportDocsPage,
});

function ImportDocsPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Link to="/">
            <Button variant="outline" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Home
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Import Documentation
            </h1>
            <p className="text-gray-600 mt-1">
              Learn about the expected formats and rules for importing different
              types of projects
            </p>
          </div>
        </div>

        {/* Table of Contents */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Table of Contents
          </h2>
          <nav className="space-y-2">
            <a
              href="#concept-create"
              className="block text-blue-600 hover:text-blue-800"
            >
              • Importing Concept Projects
            </a>
            <a
              href="#concept-bulk-update"
              className="block text-blue-600 hover:text-blue-800"
            >
              • Bulk Updating Concept Projects
            </a>
            <a
              href="#function-create"
              className="block text-blue-600 hover:text-blue-800"
            >
              • Importing Function Projects
            </a>
            <a
              href="#phrase-create"
              className="block text-blue-600 hover:text-blue-800"
            >
              • Importing Phrase Projects
            </a>
            <a
              href="#sentence-create"
              className="block text-blue-600 hover:text-blue-800"
            >
              • Importing Sentence Projects
            </a>
          </nav>
        </div>

        {/* Concept Project Import */}
        <section
          id="concept-create"
          className="bg-white rounded-lg shadow-sm p-6 mb-8"
        >
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">
            Importing Concept Projects
          </h2>
          <p className="text-gray-700 mb-4">
            When importing concepts into a new project, use a JSON file with the
            following structure:
          </p>

          <h3 className="text-lg font-medium text-gray-900 mb-2">
            JSON Structure
          </h3>
          <div className="bg-gray-100 rounded-lg p-4 mb-4">
            <pre className="text-sm text-gray-800 overflow-x-auto">
              {`[
  {
    "group_name": "Group Name",        // Required: Non-empty string
    "group_id": "uuid-string",         // Optional: UUID or null
    "group_order": 1.0,                // Required: Number (float)
    "concepts": [
      {
        "concept_name": "Concept Name",    // Required: Non-empty string
        "concept_id": "uuid-string",       // Required: Valid UUID
        "concept_order": 1.0,              // Required: Number (float)
        "description": "Description",      // Required: String or null
        "prompt": "Prompt text",           // Required: String or null
        "lesson": "Lesson content",        // Required: String or null
        "concept_subtitle": "Subtitle",    // Required: String or null
        "linked_words": []                 // Required: Array of objects
      }
    ]
  }
]`}
            </pre>
          </div>

          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Field Details
          </h3>
          <div className="space-y-3 mb-4">
            <div>
              <strong className="text-gray-900">group_name:</strong>{" "}
              <span className="text-red-600">Required non-empty string.</span>
            </div>
            <div>
              <strong className="text-gray-900">group_id:</strong>{" "}
              <span className="text-gray-600">
                Optional UUID or null. Auto-generated if missing.
              </span>
            </div>
            <div>
              <strong className="text-gray-900">group_order:</strong>{" "}
              <span className="text-red-600">Required number (float).</span>
            </div>
            <div>
              <strong className="text-gray-900">concept_name:</strong>{" "}
              <span className="text-red-600">Required non-empty string.</span>
            </div>
            <div>
              <strong className="text-gray-900">concept_id:</strong>{" "}
              <span className="text-red-600">Required valid UUID.</span>
            </div>
            <div>
              <strong className="text-gray-900">concept_order:</strong>{" "}
              <span className="text-red-600">
                Required number (float). Must be unique within group.
              </span>
            </div>
            <div>
              <strong className="text-gray-900">description:</strong>{" "}
              <span className="text-red-600">Required string or null.</span>
            </div>
            <div>
              <strong className="text-gray-900">prompt:</strong>{" "}
              <span className="text-red-600">Required string or null.</span>
            </div>
            <div>
              <strong className="text-gray-900">lesson:</strong>{" "}
              <span className="text-red-600">Required string or null.</span>
            </div>
            <div>
              <strong className="text-gray-900">concept_subtitle:</strong>{" "}
              <span className="text-red-600">Required string or null.</span>
            </div>
            <div>
              <strong className="text-gray-900">linked_words:</strong>{" "}
              <span className="text-red-600">Required array of objects.</span>
            </div>
          </div>

          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Validation Rules
          </h3>
          <ul className="list-disc list-inside text-gray-700 space-y-1">
            <li>
              <strong>Required columns:</strong> group_name, group_id,
              group_order, concepts
            </li>
            <li>
              <strong>Group validation:</strong> group_name must be non-empty
              string, group_id must be valid UUID or null, group_order must be
              number
            </li>
            <li>
              <strong>Duplicate prevention:</strong> No duplicate group_id,
              group_name, or group_order values
            </li>
            <li>
              <strong>Concept validation:</strong> Each concept must have
              concept_name, concept_id, concept_order, description, prompt,
              lesson, linked_words
            </li>
            <li>
              <strong>Concept creation:</strong> concept_subtitle is required
              for new concepts
            </li>
            <li>
              <strong>Data types:</strong> concept_id must be valid UUID,
              concept_order must be number, linked_words must be array of
              objects
            </li>
            <li>
              <strong>Uniqueness:</strong> concept_order values must be unique
              within each group, concept_ids must be unique across all concepts
            </li>
            <li>
              <strong>Content validation:</strong> concept_name cannot be empty,
              description/prompt/lesson can be null or string
            </li>
          </ul>
        </section>

        {/* Concept Project Bulk Update */}
        <section
          id="concept-bulk-update"
          className="bg-white rounded-lg shadow-sm p-6 mb-8"
        >
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">
            Bulk Updating Concept Projects
          </h2>
          <p className="text-gray-700 mb-4">
            When bulk updating an existing concept project, you can only modify
            existing concepts. The structure is similar to creation but with
            important restrictions:
          </p>

          <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-4">
            <div className="flex">
              <div className="flex-shrink-0">
                <span className="text-yellow-400">⚠️</span>
              </div>
              <div className="ml-3">
                <p className="text-sm text-yellow-700">
                  <strong>Important:</strong> You cannot add or remove concepts
                  during bulk update. Only existing concepts can be modified.
                </p>
              </div>
            </div>
          </div>

          <h3 className="text-lg font-medium text-gray-900 mb-2">
            JSON Structure
          </h3>
          <div className="bg-gray-100 rounded-lg p-4 mb-4">
            <pre className="text-sm text-gray-800 overflow-x-auto">
              {`[
  {
    "concepts": [
      {
        "concept_name": "Updated Concept Name",  // Can be updated
        "concept_id": "existing-uuid",          // Required: Must match existing concept
        "concept_order": 1,                     // Can be updated (must be unique within group)
        "description": "Updated description",   // Can be updated
        "prompt": "Updated prompt",             // Can be updated
        "lesson": "Updated lesson",             // Can be updated
        "linked_words": ["word1", "word2"]      // Can be updated
      }
    ]
  }
]`}
            </pre>
          </div>

          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Field Details
          </h3>
          <div className="space-y-3 mb-4">
            <div>
              <strong className="text-gray-900">concept_id:</strong>{" "}
              <span className="text-red-600">
                Required UUID. Must match an existing concept in the project.
              </span>
            </div>
            <div>
              <strong className="text-gray-900">concept_name:</strong>{" "}
              <span className="text-green-600">
                Can be updated. Non-empty string required.
              </span>
            </div>
            <div>
              <strong className="text-gray-900">concept_order:</strong>{" "}
              <span className="text-green-600">
                Can be updated. Must be unique within the group.
              </span>
            </div>
            <div>
              <strong className="text-gray-900">description:</strong>{" "}
              <span className="text-green-600">
                Can be updated. String or null.
              </span>
            </div>
            <div>
              <strong className="text-gray-900">prompt:</strong>{" "}
              <span className="text-green-600">
                Can be updated. String or null.
              </span>
            </div>
            <div>
              <strong className="text-gray-900">lesson:</strong>{" "}
              <span className="text-green-600">
                Can be updated. String or null.
              </span>
            </div>
            <div>
              <strong className="text-gray-900">concept_subtitle:</strong>{" "}
              <span className="text-green-600">
                Can be updated. String or null.
              </span>
            </div>
            <div>
              <strong className="text-gray-900">linked_words:</strong>{" "}
              <span className="text-green-600">
                Can be updated. Array of objects.
              </span>
            </div>
          </div>

          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Important Rules
          </h3>
          <ul className="list-disc list-inside text-gray-700 space-y-1">
            <li>
              <strong>No new concepts:</strong> You cannot add concepts that
              don't exist in the project
            </li>
            <li>
              <strong>No missing concepts:</strong> You cannot remove concepts
              from the project
            </li>
            <li>
              <strong>All existing concepts must be included:</strong> Every
              concept in the project must be present in the update
            </li>
            <li>
              <strong>Concept groups are not updated:</strong> Group information
              is ignored during bulk updates
            </li>
            <li>
              <strong>concept_id is required:</strong> Every concept must have a
              valid existing concept_id
            </li>
            <li>
              <strong>Preserves subtitles:</strong> Existing concept subtitles
              are preserved during updates
            </li>
          </ul>
        </section>

        {/* Function Project Import */}
        <section
          id="function-create"
          className="bg-white rounded-lg shadow-sm p-6 mb-8"
        >
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">
            Importing Function Projects
          </h2>
          <p className="text-gray-700 mb-4">
            Function projects organize language functions by levels. The JSON
            structure supports both simple and complex formats for importing:
          </p>

          <h3 className="text-lg font-medium text-gray-900 mb-2">
            JSON Structure
          </h3>
          <div className="bg-gray-100 rounded-lg p-4 mb-4">
            <pre className="text-sm text-gray-800 overflow-x-auto">
              {`{
  "levels": [
    {
      "level_name": "Beginner",            // Required: Non-empty string
      "level_id": "custom-level-id",       // Optional: String (auto-generated if missing)
      "level_order": 1.0,                  // Required: Number (float)
      "description": "Beginner level"      // Optional: String
    }
  ],
  "functions": [
    {
      "function_name": "Addition",         // Required: Non-empty string
      "level_id": "custom-level-id",       // Required: Must match a level
      "function_order": 1.0,               // Required: Number (float)
      "description": "Addition function",  // Optional: String
      "associated_concepts": [
        {
          "concept_id": "concept-uuid",    // Required: Valid UUID string
          "repetitions": 4,                // Required: Integer (2-6)
          "order_index": 1.0               // Required: Number (float)
        }
      ]
    }
  ]
}`}
            </pre>
          </div>

          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Field Details
          </h3>
          <div className="space-y-3 mb-4">
            <div>
              <strong className="text-gray-900">level_name:</strong>{" "}
              <span className="text-red-600">Required non-empty string.</span>
            </div>
            <div>
              <strong className="text-gray-900">level_id:</strong>{" "}
              <span className="text-gray-600">
                Optional string. Auto-generated if missing.
              </span>
            </div>
            <div>
              <strong className="text-gray-900">level_order:</strong>{" "}
              <span className="text-red-600">Required number (float).</span>
            </div>
            <div>
              <strong className="text-gray-900">function_name:</strong>{" "}
              <span className="text-red-600">Required non-empty string.</span>
            </div>
            <div>
              <strong className="text-gray-900">level_id:</strong>{" "}
              <span className="text-red-600">
                Required string. Must match an existing level.
              </span>
            </div>
            <div>
              <strong className="text-gray-900">function_order:</strong>{" "}
              <span className="text-red-600">Required number (float).</span>
            </div>
            <div>
              <strong className="text-gray-900">description:</strong>{" "}
              <span className="text-gray-600">Optional string.</span>
            </div>
            <div>
              <strong className="text-gray-900">associated_concepts:</strong>{" "}
              <span className="text-gray-600">
                Optional array. Requires concept project.
              </span>
            </div>
            <div>
              <strong className="text-gray-900">concept_id:</strong>{" "}
              <span className="text-red-600">Required valid UUID string.</span>
            </div>
            <div>
              <strong className="text-gray-900">repetitions:</strong>{" "}
              <span className="text-red-600">Required integer (2-6).</span>
            </div>
            <div>
              <strong className="text-gray-900">order_index:</strong>{" "}
              <span className="text-red-600">Required number (float).</span>
            </div>
          </div>

          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Validation Rules
          </h3>
          <ul className="list-disc list-inside text-gray-700 space-y-1">
            <li>
              <strong>Data structure:</strong> Must contain 'levels' and
              'functions' arrays
            </li>
            <li>
              <strong>Level validation:</strong> level_name required non-empty
              string, level_order required number, level_ids must be unique
            </li>
            <li>
              <strong>Function validation:</strong> function_name required
              non-empty string, level_id must reference existing level,
              function_order required number
            </li>
            <li>
              <strong>Associated concepts:</strong> Requires concept project to
              be specified, concept_id must be valid UUID
            </li>
            <li>
              <strong>Repetitions:</strong> Must be integer between 2-6
              inclusive
            </li>
            <li>
              <strong>Order index:</strong> Must be number (float) for
              associated concepts
            </li>
            <li>
              <strong>References:</strong> Functions must reference valid
              levels, concepts must exist in concept project
            </li>
            <li>
              <strong>Uniqueness:</strong> Level_ids must be unique, function
              orders must be unique per level
            </li>
          </ul>
        </section>

        {/* Phrase Project Import */}
        <section
          id="phrase-create"
          className="bg-white rounded-lg shadow-sm p-6 mb-8"
        >
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">
            Importing Phrase Projects
          </h2>
          <p className="text-gray-700 mb-4">
            Phrase projects contain language phrases organized by groups.
            Currently, phrase import uses CSV format:
          </p>

          <h3 className="text-lg font-medium text-gray-900 mb-2">
            JSON Structure
          </h3>
          <div className="bg-gray-100 rounded-lg p-4 mb-4">
            <pre className="text-sm text-gray-800 overflow-x-auto">
              {`[
  {
    "group_name": "Greetings",              // Required: Non-empty string
    "group_id": "uuid-string",              // Optional: UUID or null
    "group_order": 1.0,                     // Required: Number (float)
    "phrases": [
      {
        "phrase_id": "uuid-string",         // Required: Valid UUID
        "gloss": "Hello world",             // Required: Non-empty string
        "phrase_order": 1.0,                // Required: Number (float)
        "linked_words": []                  // Required: Array of objects
      }
    ]
  }
]`}
            </pre>
          </div>

          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Field Details
          </h3>
          <div className="space-y-3 mb-4">
            <div>
              <strong className="text-gray-900">group_name:</strong>{" "}
              <span className="text-red-600">Required non-empty string.</span>
            </div>
            <div>
              <strong className="text-gray-900">group_id:</strong>{" "}
              <span className="text-gray-600">
                Optional UUID or null. Auto-generated if missing.
              </span>
            </div>
            <div>
              <strong className="text-gray-900">group_order:</strong>{" "}
              <span className="text-red-600">Required number (float).</span>
            </div>
            <div>
              <strong className="text-gray-900">phrase_id:</strong>{" "}
              <span className="text-red-600">Required valid UUID.</span>
            </div>
            <div>
              <strong className="text-gray-900">gloss:</strong>{" "}
              <span className="text-red-600">Required non-empty string.</span>
            </div>
            <div>
              <strong className="text-gray-900">phrase_order:</strong>{" "}
              <span className="text-red-600">
                Required number (float). Must be unique within group.
              </span>
            </div>
            <div>
              <strong className="text-gray-900">linked_words:</strong>{" "}
              <span className="text-red-600">Required array of objects.</span>
            </div>
          </div>

          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Validation Rules
          </h3>
          <ul className="list-disc list-inside text-gray-700 space-y-1">
            <li>
              <strong>Required columns:</strong> group_name, group_id,
              group_order, phrases
            </li>
            <li>
              <strong>Group validation:</strong> group_name must be non-empty,
              group_id must be valid UUID or null
            </li>
            <li>
              <strong>Duplicate prevention:</strong> No duplicate group_id,
              group_name, or group_order
            </li>
            <li>
              <strong>Phrase validation:</strong> Each phrase must have gloss,
              linked_words, phrase_id, phrase_order
            </li>
            <li>
              <strong>Data types:</strong> phrase_id must be valid UUID,
              phrase_order must be number, linked_words must be array of objects
            </li>
            <li>
              <strong>Uniqueness:</strong> phrase_order values must be unique
              within each group, phrase_ids must be unique
            </li>
            <li>
              <strong>Content validation:</strong> gloss cannot be empty,
              phrases must be array of objects
            </li>
            <li>
              <strong>Project consistency:</strong> All phrase_ids must exist in
              the project for bulk updates
            </li>
          </ul>
        </section>

        {/* Sentence Project Import */}
        <section
          id="sentence-create"
          className="bg-white rounded-lg shadow-sm p-6 mb-8"
        >
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">
            Importing Sentence Projects
          </h2>
          <p className="text-gray-700 mb-4">
            Sentence projects contain complex sentence structures with
            morphological analysis, linked concepts, and dialog context:
          </p>

          <h3 className="text-lg font-medium text-gray-900 mb-2">
            JSON Structure
          </h3>
          <div className="bg-gray-100 rounded-lg p-4 mb-4">
            <pre className="text-sm text-gray-800 overflow-x-auto">
              {`[
  {
    "external_id": "unique-sentence-id",        // Required: UUID, 64-char hex, or non-empty string
    "title": "Sentence title",                 // Required: Non-empty string (max 255 chars)
    "tokens": ["word1", "word2", "word3"],     // Required: Array of strings
    "sentence_words": [],                      // Required: Array (morphological data)
    "linked_concepts": [],                     // Required: Array of concept references
    "english_sentence_variants": [],           // Required: Array of strings
    "arabic_sentence_variants": [],            // Required: Array
    "dialogs": [],                             // Required: Array of dialog objects
    "flag": "IN PROGRESS"                       // Optional: String (case-insensitive)
  }
]`}
            </pre>
          </div>

          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Field Details
          </h3>
          <div className="space-y-3 mb-4">
            <div>
              <strong className="text-gray-900">external_id:</strong>{" "}
              <span className="text-red-600">
                Required. UUID, 64-char hex string, or non-empty string.
              </span>
            </div>
            <div>
              <strong className="text-gray-900">title:</strong>{" "}
              <span className="text-red-600">
                Required non-empty string (max 255 characters).
              </span>
            </div>
            <div>
              <strong className="text-gray-900">tokens:</strong>{" "}
              <span className="text-red-600">Required array of strings.</span>
            </div>
            <div>
              <strong className="text-gray-900">sentence_words:</strong>{" "}
              <span className="text-red-600">Required array.</span>
            </div>
            <div>
              <strong className="text-gray-900">linked_concepts:</strong>{" "}
              <span className="text-red-600">
                Required array of concept references.
              </span>
            </div>
            <div>
              <strong className="text-gray-900">
                english_sentence_variants:
              </strong>{" "}
              <span className="text-red-600">Required array of strings.</span>
            </div>
            <div>
              <strong className="text-gray-900">
                arabic_sentence_variants:
              </strong>{" "}
              <span className="text-red-600">Required array.</span>
            </div>
            <div>
              <strong className="text-gray-900">dialogs:</strong>{" "}
              <span className="text-red-600">
                Required array of dialog objects.
              </span>
            </div>
            <div>
              <strong className="text-gray-900">flag:</strong>{" "}
              <span className="text-gray-600">
                Optional string (case-insensitive, auto-creates flags).
              </span>
            </div>
          </div>

          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Validation Rules
          </h3>
          <ul className="list-disc list-inside text-gray-700 space-y-1">
            <li>
              <strong>Required columns:</strong> external_id, title, tokens,
              sentence_words, linked_concepts, english_sentence_variants,
              arabic_sentence_variants, dialogs
            </li>
            <li>
              <strong>External ID validation:</strong> Must be valid UUID,
              64-character hex string, or non-empty string, must be unique
            </li>
            <li>
              <strong>Title validation:</strong> Must be non-empty string,
              maximum 255 characters
            </li>
            <li>
              <strong>Tokens validation:</strong> Must be array of strings
            </li>
            <li>
              <strong>Arrays validation:</strong> sentence_words,
              linked_concepts, english_sentence_variants,
              arabic_sentence_variants, dialogs must all be arrays
            </li>
            <li>
              <strong>Flag validation:</strong> Optional string
              (case-insensitive), auto-creates flags if they don't exist
            </li>
            <li>
              <strong>Data integrity:</strong> All linked concepts must
              reference valid concept UUIDs that exist in the system
            </li>
          </ul>
        </section>

        {/* Footer */}
        <div className="text-center text-gray-500 text-sm">
          <p>
            Need help? Contact the development team for support with import
            formats.
          </p>
        </div>
      </div>
    </div>
  );
}
