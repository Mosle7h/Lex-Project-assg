from textwrap import dedent

# from aralects.models.curriculum.schema import Lesson

from .clients import openai_client


# def get_prompt_1(concept_description: str) -> str:
def get_prompt_1() -> str:
    """Prompt to generate an unformatted lesson from a concept description"""
    prompt = dedent(
        """\
    You are an expert Modern Standard Arabic curriculum developer. Generate a short grammar lesson in English from the following description of a learning concept. You can use tables and other elements to get your point across, although, make sure that the table does not contain more than 4 columns because this will be displayed on a phone, so the width is limited. The lesson should contain:
    - Brief "Things You'll Learn" section in bullet points
    - An explanation of the concepts with relevant examples structured into 2-3 headings
    - Brief key takeaways in bullet points
    The lesson you should not be longer than 300 words and not below 200 words. It should be straight to the point and should not ask the learner to do anything (exercises) as there will be exercises after the learners read this grammar lesson. Do not include concepts that are outside the scope of this description. Whenever explain Arabic morphology, use the plus sign to segment words into their morphemes, if needed."""
        # Concept description:
        # {concept_description}
    )
    return prompt  # .format(concept_description=concept_description)


# def get_prompt_2(unformatted_lesson_content: str) -> str:
def get_prompt_2() -> str:
    """Prompt to generate a formatted lesson from an unformatted lesson"""
    prompt = dedent(
        """\
    Format the following output with bolding, italics, and colors when needed to emphasize important terms. Use colors to link elements visually and make sure that tokens referring to the same entity have the same color. Finally, identify Arabic words which I could add an underline and tooltip to and add a tag so that I can later locate them and run them through a model to generate the tooltip content. Generate the output in HTML while strictly adhering to the following style and guidelines:
    - No CSS styles
    - For colors just use one of the following classes: black, gray, white, blue, purple, red
    - For text that supports tooltip add the following attribute: tooltip-id="example-tooltip-id"
    - For tooltip content, add the following tag: <tooltip id="example-tooltip-id">content goes here</tooltip>
    - Allowed components:
    <h1>
    <h2>
    <p>
    <b>
    <i>
    <span>
    <table>
    <thead>
    <tr>
    <th>
    <tbody>
    <td>
    <ul>
    <li>
    <tooltip>"""
        # The Lesson content in question:
        # {unformatted_lesson_content}
    )
    return prompt  # .format(unformatted_lesson_content=unformatted_lesson_content)


async def generate_lesson_openai(concept_description: str, system_prompt: str | None = None) -> str:
    gpt_model = "gpt-5"
    if system_prompt:
        generate_lesson_response = openai_client.responses.create(
            model=gpt_model, instructions=system_prompt, input=concept_description
        )
        return generate_lesson_response.output_text
    prompt_generate_lesson = get_prompt_1()
    generate_lesson_response = openai_client.responses.create(
        model=gpt_model, instructions=prompt_generate_lesson, input=concept_description
    )
    # unformatted_lesson_content = generate_lesson_response.choices[0].message.parsed
    unformatted_lesson_content = generate_lesson_response.output_text
    prompt_format_lesson = get_prompt_2()
    format_lesson_response = openai_client.responses.create(
        model=gpt_model, instructions=prompt_format_lesson, input=unformatted_lesson_content
    )

    return format_lesson_response.output_text
