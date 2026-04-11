/**
 * Import required modules from Express and the model file.
 * - Request and Response are types from Express used for handling HTTP requests and responses.
 * - getOne, getAll, and addOne are functions from the model that interact with the database.
 */
import { Request, Response } from "express";
import { getAll, getOne, addOne, updateOnePokemon, deleteOne } from "./model";
import { ObjectId } from "mongodb";
import { get } from "http";

/**
 * TODO: Copy the route handling logic from the previous exercise
 * into these functions. You will need to use the data from
 * the model.ts file to handle the requests.
 */

/**
 * Handles GET requests to /pokemon.
 * Retrieves all Pokemon from the database and sends them as a response.
 */
export const getAllPokemon = async (req: Request, res: Response) => {
	try {
		const pokemon = await getAll(); // Get collection

		res.status(200).json({
			success: true,
			pokemon,
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: "Internal server error",
		});
	}
};

/**
 * Handles GET requests to /pokemon/:id
 * Fetches a single Pokemon by its ID.
 */
export const getOnePokemon = async (req: Request, res: Response) => {
	console.log(`Getting one Pokemon by ID `);
	const pokemonId = req.params.id; // Extract ID from request parameters
	try {
		const foundPokemon = await getOne(pokemonId); // Get collection
		if (!ObjectId.isValid(pokemonId)) {
			res.status(400).json({
				success: false,
				message: "Invalid Pokemon ID format",
			});
			return;
		}

		/** TODO Return appropriate server responses */
		if (foundPokemon) {
			res.status(200).json({
				success: true,
				pokemon: foundPokemon,
			});
		} else {
			res.status(404).json({
				success: false,
				message: "Pokemon not found",
			});
		}
	} catch (error) {
		console.error("Error fetching Pokemon:", error);
		res.status(500).json({
			success: false,
			message: "Internal server error",
		});
	}
};

/**
 * POST /pokemon - Adds a new Pokemon to the database.
 */
export const createPokemon = async (req: Request, res: Response) => {
	console.log(`Adding a new Pokemon `);
	try {
		const newPokemon = req.body;

		if (!newPokemon || !newPokemon.name || !newPokemon.type) {
			res.status(400).json({
				success: false,
				message: "Invalid Pokemon data",
			});
			return;
		}
		/** TODO Return appropriate server responses */
		const result = await addOne(newPokemon);
		res.status(201).json({
			success: true,
			pokemon: result,
		});
	} catch (error) {
		console.error("Error adding Pokemon:", error);
		res.status(500).json({
			success: false,
			message: "Internal server error",
		});
	}
};

/**
 * PUT /pokemon/:id - Updates an existing Pokemon by its ID.
 */
export const updatePokemon = async (req: Request, res: Response) => {
	const pokemonId = req.params.id; // Extract ID from request parameters
	const updatedData = req.body;
	try {
		/** Complete this section */
		if (!ObjectId.isValid(pokemonId)) {
			return res.status(400).json({
				success: false,
				message: "Invalid Pokemon ID format",
			});
		}

		const updatedPokemon = await updateOnePokemon(pokemonId, updatedData);
		if (!updatedPokemon) {
			return res.status(404).json({
				success: false,
				message: "Pokemon not found",
			});
		} else {
			return res.status(200).json({
				success: true,
				pokemon: updatedPokemon,
			});
		}
	} catch (error) {
		console.error("Error updating Pokemon:", error);
		res.status(500).json({ message: "Internal server error" });
	}
};

/**
 * DELETE /pokemon/:id - Deletes a Pokemon from the database by its ID.
 */
export const deletePokemon = async (req: Request, res: Response) => {
	const pokemonId = req.params.id; // Extract ID from request parameters
	try {
		/** Complete this section */
		if (!ObjectId.isValid(pokemonId)) {
			return res.status(400).json({
				success: false,
				message: "Invalid Pokemon ID format",
			});
		}
		const deleteResult = await deleteOne(pokemonId);
		if (deleteResult?.deletedCount === 0) {
			return res.status(404).json({
				success: false,
				message: "Pokemon not found",
			});
		} else {
			return res.status(200).json({
				success: true,
				message: "Pokemon deleted successfully",
			});
		}
	} catch (error) {
		console.error("Error deleting Pokemon:", error);
		return res.status(500).json({
			success: false,
			message: "Internal server error",
		});
	}
};
