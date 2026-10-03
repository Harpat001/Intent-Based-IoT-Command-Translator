from flask import Flask, request, jsonify
from flask_cors import CORS

from services.ai_service import interpret_command


app = Flask(__name__)
CORS(app)


@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "Backend is running"
    })


@app.route("/interpret", methods=["POST"])
def interpret():
    data = request.get_json()

    command = data.get("command", "").strip()

    if not command:
        return jsonify({
            "error": "Command is required"
        }), 400

    try:
        result = interpret_command(command)

        if result.status == "needs_clarification":
            return jsonify({
                "status": "needs_clarification",
                "message": result.clarification,
                "json": result.model_dump()
            })

        return jsonify({
            "status": "complete",
            "device": result.command.device_id,
            "action": result.command.action,
            "value": result.command.value,
            "message": "The command was interpreted successfully.",
            "json": result.model_dump()
        })

    except Exception as error:
        print("AI interpretation error:", error)

        error_message = str(error)

        if "RESOURCE_EXHAUSTED" in error_message or "429" in error_message:
            return jsonify({
                "error": "Gemini API quota exceeded. Please try again later."
            }), 429

        return jsonify({
            "error": "Failed to interpret command"
        }), 500


if __name__ == "__main__":
    app.run(debug=True)