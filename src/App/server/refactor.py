
input_file = 'c:/Users/piyus/Downloads/apps/server/main.py'
with open(input_file, 'r', encoding='utf-8') as f:
    lines = f.readlines()

out_lines = []
in_extract = False
extracted_lines = []
start_idx = -1
end_idx = -1

for i, line in enumerate(lines):
    if 'await safe_send({"transcription": transcribed_text})' in line:
        start_idx = i + 1
    
    if start_idx != -1 and i >= start_idx:
        if 'except asyncio.CancelledError:' in line and i > start_idx + 180:
            end_idx = i
            break

if start_idx != -1 and end_idx != -1:
    extracted_lines = lines[start_idx:end_idx]
    
    # Prepend replacement call
    new_content = lines[:start_idx]
    new_content.append('                await process_text_segment(transcribed_text, image_data)\n')
    new_content.append('\n')
    new_content.extend(lines[end_idx:end_idx+6]) # append CancelledError and Exception blocks
    
    # Write the new function
    new_content.append('\n        async def process_text_segment(transcribed_text, image_data=None):\n')
    new_content.append('            try:\n')
    # The extracted lines are indented with 16 spaces. The function contents should be 16 spaces.
    new_content.extend(extracted_lines)
    new_content.append('            except asyncio.CancelledError:\n')
    new_content.append('                logger.info("Text processing cancelled")\n')
    new_content.append('                raise\n')
    new_content.append('            except Exception as e:\n')
    new_content.append('                logger.error(f"Error processing text segment: {e}")\n')
    new_content.append('                import traceback\n')
    new_content.append('                logger.error(f"Full traceback: {traceback.format_exc()}")\n\n')
    
    # Remaining lines after the old exception block
    new_content.extend(lines[end_idx+7:]) # skip over 7 lines of exception handling
    
    with open(input_file, 'w', encoding='utf-8') as f:
        f.writelines(new_content)
    print("Refactoring successful.")
else:
    print("Could not find boundaries.")
