// Debounce Time (ms)
const debounceTime = 750; 

const localDb = {
    "coffees": [
        {
            "roaster": "The Maillard Project",
            "name": "Feature One (v4.4)",
            "country": ["Brazil", "Ethiopia", "Colombia", "Nicaragua"],
            "region": null,
            "metresAboveSeaLevel": null,
            "process": "Natural/Wine",
            "tastingNotes": ["Milk Chocolate", "Creme Brulee", "Berries"],
            "recipes": [
                {
                    "grind": "1.8",
                    "grinder": "Timemore 078s",
                    "brewMethod": "Espresso",
                    "weightIn": 19,
                    "weightOut": 38,
                    "extractionTime": 20,
                    "extractionTimeUnits": "Seconds",
                    "notes": "Winey. Good with milk."
                },
                {
                    "grind": "18",
                    "grinder": "Timemore 078s",
                    "brewMethod": "Cold Brew",
                    "weightIn": 80,
                    "weightOut": 1080,
                    "extractionTime": 8,
                    "extractionTimeUnits": "Hours",
                    "notes": "Smooth and chocolatey."
                },
                {
                    "grind": "6",
                    "grinder": "Timemore 078s",
                    "brewMethod": "Pour Over",
                    "weightIn": 16,
                    "weightOut": 256,
                    "extractionTime": 140,
                    "extractionTimeUnits": "Seconds",
                    "steps": [
                        {
                            "name": "bloom",
                            "waterG": 40,
                            "duration": 30,
                            "durationUnits": "Seconds",
                            "notes": "Pour 40g, let bloom"
                        },
                        {
                            "name": "stage1",
                            "waterG": 120,
                            "duration": 45,
                            "durationUnits": "Seconds",
                            "notes": "Slow circular pour to 160g total"
                        },
                        {
                            "name": "stage2",
                            "waterG": 256,
                            "duration": 65,
                            "durationUnits": "Seconds",
                            "notes": "Finish pour to target 256g total"
                        }
                    ],
                    "notes": "Sweet and balanced with a clean finish."
                }
            ]
        }
    ]
};

// Table Targets
const clearSearchButtonId = "btn--clear-search";
const clearGrinderButtonId = "btn--clear-grinder";
const grinderDropdownId = "dropdown--grinders";

// Inputs
const grinderInputId = "input--grinder";
const searchInputId = "input--search";

// Loads table from JSON file and sets up inputs with debouncing
function onLoad() {

    window.jsonDb = localDb

    getJsonDbForWindow()
        .then(() => setupDebounce(document.getElementById(searchInputId), (searchTerm) => populateCoffeeTable(searchTerm)))
        .then(() => populateGrinderDropdown())
        .then(() => populateCoffeeTable())
        .catch(err => console.error(err));
}

// Fetches current JSON config
async function getJsonDbForWindow() {
    // Fetch current JSON
    const jsonDbFilePath = 'https://matthewtopping.com.au/resources/coffee-dictionary/coffee-db.json';
    return fetch(jsonDbFilePath)
        .then(db => db.json())
        .then(jsonDb => window.jsonDb = jsonDb)
        .catch(err => console.error(err));
}

function populateGrinderDropdown() {
    if (!window.jsonDb) {
        console.error("JSON database not loaded. Call getJsonDbForWindow() first.");
        return; // Stop execution if JSON DB is not loaded
    }

    var allGrinders = window.jsonDb.coffees
        .flatMap(coffee => coffee.recipes.map(recipe => recipe.grinder));

    var uniqueGrinders = [...new Set(allGrinders)].sort(); // Remove duplicates and sort

    const grinderDropdown = document.getElementById(grinderDropdownId);
    const grinderInput = document.getElementById(grinderInputId);

    uniqueGrinders.forEach(grinder => {
        // Create dropdown button
        const button = document.createElement("button");
        button.id = `grinder-option--${idSafeName(grinder)}`;
        button.className = "dropdown-item";
        button.type = "button";
        button.textContent = grinder;
        button.onclick = () => setGrinderFilter(grinder);

        // Append to dropdown list item
        const li = document.createElement("li");
        li.appendChild(button);

        // Append to dropdown menu
        grinderDropdown.appendChild(li);
    });
}

function idSafeName(name) {
    return name.replace(/\s+/g, '-').toLowerCase();
}

function setGrinderFilter(grinder) {
    const grinderInput = document.getElementById("input--grinder");
    grinderInput.value = grinder;

    // Remove 'active' attribute from all dropdown items
    const currentlyActiveGrinder = document.querySelector("#dropdown--grinders .dropdown-item.active");
    currentlyActiveGrinder.classList.remove("active");

    // Add 'active' class to the selected grinder button
    const selectedGrinder = document.getElementById(`grinder-option--${idSafeName(grinder)}`);
    selectedGrinder.classList.add("active");

    populateCoffeeTable();
}

// Populates the machine table with all rows 
// OPTIONAL: Search term to filter out rows based on machine name
function populateCoffeeTable(searchString = null) {
    // Ensure the JSON database is loaded
    if (!window.jsonDb) {
        console.error("JSON database not loaded. Call getJsonDbForWindow() first.");
        return; // Stop execution if JSON DB is not loaded
    }

    // Fetch and clear the table body
    const coffeeTable = document.getElementById("tbody--coffees");
    coffeeTable.innerHTML = "";

    // Filter out machines without totalStackWeight and by search string
    const filteredMachines = allMachines.filter(machine => {
        if (!machine.totalStackWeight) return false;
        if (searchString && machine.machineName && !machine.machineName.toLowerCase().includes(searchString.toLowerCase())) return false;
        return true;
    });

    // Sort alphabetically by machineName
    filteredMachines.sort((a, b) => {
        if (!a.machineName || !b.machineName) return 0;
        return a.machineName.localeCompare(b.machineName);
    });

    // Render table rows
    filteredMachines.forEach(machine => coffeeTable.appendChild(createMachineTableRow(machine)));
}

// Converts series names into a single char. Saves space in table.
function convertSeriesToSingleChar(seriesName) {
    switch(seriesName) {
        case "Infinity":
            return "&#8734;";
        case "Alpha":
            return "&#945;";
    }
    return seriesName.charAt(0).toUpperCase();
}

// Calculates the weight per plate based on all available datapoints for a machine
function calculatePlateWeight(machineDetails) {
    var numOfStacks = machineDetails.numOfStacks ?? 1;
    var numOfPlates = machineDetails.numOfPlates ?? 1;
    var pulleyRatio = machineDetails.pulleyRatio ?? 1;

    const result = machineDetails.totalStackWeight / numOfStacks / numOfPlates / pulleyRatio;
    return Math.round(result * 100) / 100; // Round to 2 decimal places
}

// Calculates and sets the total weight field
function setWeightTotal(numberOfPlates){
    const weightPerPlateElement = document.getElementById(plateWeighInputtId);
    const totalWeightElement = document.getElementById(totalWeightInputId);

    if(!numberOfPlates) {
        totalWeightElement.value = null;
        return; // Exit early if no plates are specified
    }

    if(weightPerPlateElement.value && totalWeightElement) {
        const result = weightPerPlateElement.value * numberOfPlates;
        totalWeightElement.value = Math.round(result * 100) / 100; // Round to 2 decimal places
    }
}

// Calculates and sets the number of plates 
function setNumOfPlates(totalWeight){
    const weightPerPlateElement = document.getElementById(plateWeighInputtId);
    const numOfPlatesElement = document.getElementById(numOfPlatesInputId);

    if(!totalWeight) {
        numOfPlatesElement.value = null;
        return; // Exit early if no total weight is specified
    }

    if(weightPerPlateElement.value && numOfPlatesElement) {
        const result = totalWeight / weightPerPlateElement.value;
        numOfPlatesElement.value = Math.round(result * 100) / 100; // Round to 2 decimal places
    }
}

// Set UI state based on the selected machine
function setMachineContext(machine){
    const plateWeightInput = document.getElementById(plateWeighInputtId);
    plateWeightInput.value = calculatePlateWeight(machine);

    var machinePrefix = document.getElementById(machineNameInputId)
    if(machinePrefix){
        machinePrefix.innerHTML = machine.machineName;
    }
    else {
        machinePrefix = document.createElement("span");
        machinePrefix.id = machineNameInputId;
        machinePrefix.className = "input-group-text input-group--max-50";
        machinePrefix.innerHTML = machine.machineName;
        plateWeightInput.parentNode.insertBefore(machinePrefix, plateWeightInput);
    }

    var clearSuffix = document.getElementById(clearContextButtonId);
    if(!clearSuffix){
        const clearButton = document.createElement("button");
        clearButton.id = clearContextButtonId;
        clearButton.className = "btn btn-danger";
        clearButton.onclick = () => clearMachineContext();

        const trashIcon = document.createElement("i");
        trashIcon.className = "fas fa-trash";

        clearButton.appendChild(trashIcon);
        plateWeightInput.parentNode.append(clearButton);
    }

    clearElementValueById(numOfPlatesInputId);
    clearElementValueById(totalWeightInputId);

    // Enable numOfPlates and totalWeight fields
    setInputStateById(numOfPlatesInputId, true);
    setInputStateById(totalWeightInputId, true);
}

// Removes the current machine from the UI state
function clearMachineContext(){
    clearElementValueById(plateWeighInputtId);
    clearElementValueById(numOfPlatesInputId);
    clearElementValueById(totalWeightInputId);

    // Disable numOfPlates and totalWeight fields
    setInputStateById(numOfPlatesInputId, false);
    setInputStateById(totalWeightInputId, false);

    removeElementById(machineNameInputId);
    removeElementById(clearContextButtonId);
}

// Clears the search box and reload table unfiltered
function clearSearchContext(){
    const searchInput = document.getElementById(searchInputId);
    searchInput.value = null;
    populateCoffeeTable();
}

function clearGrinderFilter(){
    clearElementValueById(grinderInputId);
    var activeOptions = document.querySelectorAll(`#${grinderDropdownId} .dropdown-item.active`);
    activeOptions.forEach(option => option.classList.remove("active"));
    populateCoffeeTable();
}

// Sets up search debouncing
function setupDebounce(element, callback) {
    // Setup filter inputs and their event listeners
    var timeout = null;

    element.addEventListener("keyup", () => {
        // Set loading state
        toggleInputLoading(element.id, true);
        clearTimeout(timeout);

        // Use a timeout to debounce the input
        timeout = setTimeout(() => {
            callback(element.value);
            toggleInputLoading(element.id, false);
        }, debounceTime);
    });
}

// Helper to set an element's value to null by ID
function clearElementValueById(id) {
    const el = document.getElementById(id);
    if (el) el.value = null;
}

// Helper to remove an element by ID
function removeElementById(id) {
    const el = document.getElementById(id);
    if (el) el.remove();
}

// Helper to toggle the enabled state of an input by ID
function setInputStateById(id, isEnabled) {
    const el = document.getElementById(id);
    if (el) el.disabled = !isEnabled;
}

// Helper to create a table row for a machine
function createMachineTableRow(machine) {
    const tableRow = document.createElement("tr");

    // Create series cell
    const seriesCell = document.createElement("td");
    seriesCell.className = "font--default";
    seriesCell.innerHTML = convertSeriesToSingleChar(machine._seriesName);
    seriesCell.ariaLabel = machine._seriesName; // Set aria-label for accessibility

    // Create machine cell
    const machineCell = document.createElement("th");
    machineCell.scope = "row";
    machineCell.textContent = machine.machineName;
    machineCell.ariaLabel = machine.machineName; // Set aria-label for accessibility

    // Create weight cell
    var plateWeight = calculatePlateWeight(machine);
    const weightCell = document.createElement("td");
    weightCell.textContent = `${plateWeight}kg`;
    weightCell.ariaLabel = plateWeight; // Set aria-label for accessibility

    // Create set button cell
    const setCell = document.createElement("td");
    const setButton = document.createElement("button");
    setButton.type = "button";
    setButton.className = "btn btn-primary";
    setButton.textContent = "Set";
    setButton.ariaLabel = `Set plate weight calculator to ${machine.machineName}`;
    setButton.onclick = () => setMachineContext(machine);
    setCell.appendChild(setButton);

    // Append cells to the row
    tableRow.appendChild(seriesCell);
    tableRow.appendChild(machineCell);
    tableRow.appendChild(weightCell);
    tableRow.appendChild(setCell);

    return tableRow;
}

function toggleInputLoading (inputId, isLoading){
    const spinner = document.querySelector(`span[for="${inputId}"]`);
    const icon = document.querySelector(`i[for="${inputId}"]`);

    if(isLoading){
        icon.classList.add('d-none');
        spinner.classList.remove('d-none');
    } else {
        icon.classList.remove('d-none');
        spinner.classList.add('d-none');
    }
}