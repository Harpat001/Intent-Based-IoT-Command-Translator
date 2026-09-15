from services.ai_service import interpret_command


command = "Turn on the bedroom light"

result = interpret_command(command)

print(result)
print(result.model_dump())